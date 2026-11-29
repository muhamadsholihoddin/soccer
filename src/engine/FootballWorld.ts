import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CameraPreset,
  ControlAction,
  DailyChallengeMetric,
  DifficultyLevel,
  MatchConfig,
  StadiumTheme,
  StemLabParams,
  TechniqueId,
  VirtualInputState,
  WorldHudTelemetry,
} from '../types/game';
import {
  animatePlayerPose,
  ArticulatedPlayer,
  createBallModel,
  createConeModel,
  createPlayerModel,
  createStadiumEnvironment,
  createTrophyModel,
  StadiumBundle,
  updatePlayerAppearance,
} from './models';
import { createContactShadowTexture } from './textures';
import { soundEngine } from '../utils/audioEngine';
import { TACTICAL_PROMPTS } from '../data/curriculumData';

export type WorldModeConfig =
  | { kind: 'intro' }
  | { kind: 'training'; technique: TechniqueId; level: 1 | 2 | 3 | 4 }
  | { kind: 'stem'; params: StemLabParams }
  | { kind: 'skill_challenge'; difficulty: DifficultyLevel }
  | { kind: 'match'; config: MatchConfig }
  | { kind: 'result'; jerseyColor: string };

interface SimActor {
  model: ArticulatedPlayer;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  facing: number;
  team: 'home' | 'away' | 'coach' | 'ref';
  role: 'gk' | 'def' | 'mid' | 'fwd' | 'npc';
  homeAnchor: THREE.Vector3;
  name: string;
}

export interface WorldCallbacks {
  onTelemetry: (t: WorldHudTelemetry) => void;
  onMissionComplete: (result: {
    score: number;
    accuracy: number;
    stars: 1 | 2 | 3;
    detail: string;
  }) => void;
  onMatchEnd: (result: { homeGoals: number; awayGoals: number; score: number }) => void;
  onSkillChallengeEnd: (result: { score: number; timeUsed: number; success: boolean }) => void;
  onTechniqueEvent?: (event: { metric: DailyChallengeMetric; count: number }) => void;
}

// Pre-allocated scratch math helpers (Zero GC in tick)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _camTargetPos = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _dummyObj = new THREE.Object3D();

const PITCH_HALF_X = 44.0;
const PITCH_HALF_Z = 29.0;
const GOAL_HALF_W = 3.66;
const GOAL_HEIGHT = 2.44;
const BALL_RADIUS = 0.22;
const BALL_MASS = 0.43; // kg
const GRAVITY = 9.81;

export class FootballWorld {
  private container: HTMLElement;
  private callbacks: WorldCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  private stadium: StadiumBundle;
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private contactTex: THREE.Texture;

  private ballBundle: { group: THREE.Group; mesh: THREE.Mesh; shadow: THREE.Mesh };
  private ballPos = new THREE.Vector3(0, BALL_RADIUS, 0);
  private ballVel = new THREE.Vector3(0, 0, 0);
  private ballSpin = new THREE.Vector3(0, 0, 0);
  private lastTouchTeam: 'home' | 'away' | null = null;
  private ballOwner: SimActor | null = null;

  // Dynamic mode groups
  private propsGroup = new THREE.Group();
  private actorsGroup = new THREE.Group();
  private visualizersGroup = new THREE.Group();
  private actors: SimActor[] = [];
  private activeActor: SimActor | null = null;

  // Helpers & visual lines
  private aimLine: THREE.Line;
  private trajectoryLine: THREE.Line;
  private targetRing: THREE.Mesh;
  private trophyMesh: THREE.Group | null = null;
  private confettiMesh: THREE.InstancedMesh | null = null;

  // Mode & state
  private mode: WorldModeConfig = { kind: 'intro' };
  private cameraPreset: CameraPreset = 'broadcast';
  private paused = false;
  private modeTimeLeft = 90;
  private elapsedModeTime = 0;
  private score = 0;
  private attempts = 0;
  private successes = 0;
  private obstaclesCleared = 0;
  private obstaclesTotal = 0;
  private homeGoals = 0;
  private awayGoals = 0;
  private goalCelebrateTimer = 0;
  private closeUpTimer = 0;
  private crowdExciteTimer = 0;

  // Training / challenge state
  private cones: THREE.Vector3[] = [];
  private gates: { pos: THREE.Vector3; passed: boolean; ring: THREE.Mesh }[] = [];
  private targets: { pos: THREE.Vector3; radius: number; hit: boolean; mesh: THREE.Mesh; mate?: SimActor }[] = [];
  private headingPhase: 'wait' | 'incoming' | 'decision' | 'done' = 'wait';
  private headingTimer = 0;
  private headingFlightTimer = 0;
  private ballResetTimer = 0;
  private skillStage: 1 | 2 | 3 | 4 = 1;
  private promptTriggerTimer = 18;
  private activeTacticalPromptId: string | null = null;
  private feedbackText = 'Siap bermain di Stadion Esperino!';
  private feedbackTone: WorldHudTelemetry['feedbackTone'] = 'neutral';
  private commentaryText = '';
  private missionEnded = false;

  // Input state
  private input: VirtualInputState = {
    moveX: 0,
    moveY: 0,
    sprint: false,
    chargingShot: false,
    shotPower: 0,
  };
  private stamina = 100;
  private hudEmitAccum = 0;
  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, callbacks: WorldCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return false;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';

    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.renderer.setSize(w, h, false);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#060c1a');
    this.scene.fog = new THREE.FogExp2('#060c1a', 0.0055);

    this.camera = new THREE.PerspectiveCamera(46, w / h, 0.2, 350);
    this.camera.position.set(0, 22, 36);

    // Mandatory studio environment reflection
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    pmrem.dispose();

    // 3-point Stadium Lighting Rig
    this.hemiLight = new THREE.HemisphereLight('#7dd3fc', '#0f291e', 0.85);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#fff7ed', 1.85);
    this.keyLight.position.set(28, 42, 24);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    const d = 46;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.camera.near = 5;
    this.keyLight.shadow.camera.far = 110;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight('#38bdf8', 0.7);
    this.rimLight.position.set(-30, 24, -28);
    this.scene.add(this.rimLight);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.contactTex = createContactShadowTexture();
    this.stadium = createStadiumEnvironment(maxAniso);
    this.scene.add(this.stadium.group);

    this.ballBundle = createBallModel(maxAniso);
    this.scene.add(this.ballBundle.group);

    this.scene.add(this.propsGroup, this.actorsGroup, this.visualizersGroup);

    // Aim Line & Trajectory Line
    const aimGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0.08, 0),
      new THREE.Vector3(6, 0.08, 0),
    ]);
    this.aimLine = new THREE.Line(
      aimGeo,
      new THREE.LineDashedMaterial({ color: '#38bdf8', dashSize: 0.55, gapSize: 0.3 })
    );
    this.aimLine.visible = false;
    this.scene.add(this.aimLine);

    const trajGeo = new THREE.BufferGeometry().setFromPoints(
      Array.from({ length: 32 }, () => new THREE.Vector3())
    );
    this.trajectoryLine = new THREE.Line(
      trajGeo,
      new THREE.LineBasicMaterial({ color: '#fbbf24' })
    );
    this.trajectoryLine.visible = false;
    this.scene.add(this.trajectoryLine);

    this.targetRing = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.45, 32),
      new THREE.MeshBasicMaterial({
        color: '#10b981',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      })
    );
    this.targetRing.rotation.x = -Math.PI / 2;
    this.targetRing.position.y = 0.05;
    this.targetRing.visible = false;
    this.scene.add(this.targetRing);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);
    window.addEventListener('resize', this.handleResize);

    this.configureMode({ kind: 'intro' });
    this.clock.start();
    this.tick();
  }

  private handleResize = () => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  };

  public setCameraPreset(preset: CameraPreset) {
    this.cameraPreset = preset;
  }

  public setPaused(p: boolean) {
    this.paused = p;
  }

  public setInput(partial: Partial<VirtualInputState>) {
    Object.assign(this.input, partial);
  }

  public setStadiumTheme(theme: StadiumTheme) {
    if (theme === 'night') {
      this.scene.background = new THREE.Color('#060c1a');
      this.scene.fog = new THREE.FogExp2('#060c1a', 0.0052);
      this.stadium.skyMat.color.set('#060c1a');
      this.keyLight.color.set('#fff7ed');
      this.keyLight.intensity = 1.9;
      this.hemiLight.color.set('#7dd3fc');
      this.hemiLight.intensity = 0.85;
      this.stadium.floodlightMats.forEach((m) => (m.emissiveIntensity = 2.2));
    } else if (theme === 'afternoon') {
      this.scene.background = new THREE.Color('#38bdf8');
      this.scene.fog = new THREE.FogExp2('#7dd3fc', 0.0038);
      this.stadium.skyMat.color.set('#38bdf8');
      this.keyLight.color.set('#fffbeb');
      this.keyLight.intensity = 2.2;
      this.hemiLight.color.set('#bae6fd');
      this.hemiLight.intensity = 1.1;
      this.stadium.floodlightMats.forEach((m) => (m.emissiveIntensity = 0.2));
    } else {
      // dusk
      this.scene.background = new THREE.Color('#1e1b4b');
      this.scene.fog = new THREE.FogExp2('#312e81', 0.0046);
      this.stadium.skyMat.color.set('#1e1b4b');
      this.keyLight.color.set('#fdba74');
      this.keyLight.intensity = 1.75;
      this.hemiLight.color.set('#f472b6');
      this.hemiLight.intensity = 0.9;
      this.stadium.floodlightMats.forEach((m) => (m.emissiveIntensity = 1.7));
    }
  }

  private clearDynamicGroups() {
    this.propsGroup.clear();
    this.actorsGroup.clear();
    this.visualizersGroup.clear();
    this.actors = [];
    this.activeActor = null;
    this.cones = [];
    this.gates = [];
    this.targets = [];
    this.aimLine.visible = false;
    this.trajectoryLine.visible = false;
    this.targetRing.visible = false;
    this.trophyMesh = null;
    this.confettiMesh = null;
    this.ballOwner = null;
    this.goalCelebrateTimer = 0;
    this.closeUpTimer = 0;
    this.headingFlightTimer = 0;
    this.ballResetTimer = 0;
  }

  private spawnActor(
    x: number,
    z: number,
    team: SimActor['team'],
    role: SimActor['role'],
    jerseyColor: string,
    shortsColor: string,
    num: string,
    name: string
  ): SimActor {
    const model = createPlayerModel({
      jerseyColor,
      shortsColor,
      numberText: num,
      isGoalkeeper: role === 'gk',
      shadowTexture: this.contactTex,
    });
    model.root.position.set(x, 0, z);
    this.actorsGroup.add(model.root);
    const actor: SimActor = {
      model,
      pos: model.root.position,
      vel: new THREE.Vector3(),
      facing: team === 'home' ? Math.PI / 2 : -Math.PI / 2,
      team,
      role,
      homeAnchor: new THREE.Vector3(x, 0, z),
      name,
    };
    this.actors.push(actor);
    return actor;
  }

  public configureMode(cfg: WorldModeConfig) {
    this.mode = cfg;
    this.clearDynamicGroups();
    this.paused = false;
    this.missionEnded = false;
    this.score = 0;
    this.attempts = 0;
    this.successes = 0;
    this.obstaclesCleared = 0;
    this.obstaclesTotal = 0;
    this.homeGoals = 0;
    this.awayGoals = 0;
    this.elapsedModeTime = 0;
    this.stamina = 100;
    this.activeTacticalPromptId = null;
    this.ballVel.set(0, 0, 0);
    this.ballSpin.set(0, 0, 0);

    if (cfg.kind === 'intro') {
      this.setStadiumTheme('night');
      this.ballPos.set(0, BALL_RADIUS, 0);
      // Warmup players around center circle & wings
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const a = this.spawnActor(
          Math.cos(ang) * 14,
          Math.sin(ang) * 10,
          i % 2 === 0 ? 'home' : 'away',
          'mid',
          i % 2 === 0 ? '#0ea5e9' : '#10b981',
          '#0f172a',
          String(i + 7),
          `Pemain ${i + 1}`
        );
        a.facing = ang + Math.PI / 2;
      }
      this.feedbackText = 'Stadion Esperino Siap · Pilih Mulai untuk Bermain';
      this.feedbackTone = 'neutral';
    } else if (cfg.kind === 'training') {
      this.setStadiumTheme('night');
      this.setupTraining(cfg.technique, cfg.level);
    } else if (cfg.kind === 'stem') {
      this.setStadiumTheme('afternoon');
      this.setupStemLab(cfg.params);
    } else if (cfg.kind === 'skill_challenge') {
      this.setStadiumTheme('dusk');
      this.setupSkillChallenge(cfg.difficulty);
    } else if (cfg.kind === 'match') {
      this.setStadiumTheme(cfg.config.stadium);
      this.setupMatch(cfg.config);
    } else if (cfg.kind === 'result') {
      this.setStadiumTheme('night');
      this.setupResultPodium(cfg.jerseyColor);
    }

    this.syncBallMesh();
    this.emitHudTelemetry();
  }

  private setupTraining(technique: TechniqueId, level: 1 | 2 | 3 | 4) {
    this.modeTimeLeft = 90;
    if (technique === 'passing') {
      this.obstaclesTotal = 4;
      const me = this.spawnActor(-12, 0, 'home', 'mid', '#0ea5e9', '#0f172a', '10', 'Kamu (Kapten)');
      me.model.ring.visible = true;
      this.activeActor = me;
      this.ballPos.set(-10.8, BALL_RADIUS, 0);
      this.ballOwner = me;

      const dist = level === 1 ? 10 : level === 2 ? 18 : level === 3 ? 16 : 17;
      const matePositions: [number, number][] = [
        [-10 + dist, -7],
        [-10 + dist, 7],
      ];
      matePositions.forEach(([mx, mz], idx) => {
        const mate = this.spawnActor(mx, mz, 'home', 'fwd', '#0ea5e9', '#0f172a', idx === 0 ? '9' : '11', `Rekan ${idx + 1}`);
        mate.facing = -Math.PI / 2;
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(1.4, 1.85, 32),
          new THREE.MeshBasicMaterial({ color: '#10b981', side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(mx, 0.04, mz);
        this.propsGroup.add(ring);
        this.targets.push({ pos: new THREE.Vector3(mx, 0, mz), radius: 2.2, hit: false, mesh: ring, mate });
      });

      if (level >= 3) {
        // Obstacle cones between passer and targets
        for (let i = -2; i <= 2; i++) {
          const cx = -2;
          const cz = i * 3.2;
          const cone = createConeModel();
          cone.position.set(cx, 0, cz);
          this.propsGroup.add(cone);
          this.cones.push(new THREE.Vector3(cx, 0, cz));
        }
      }
      this.aimLine.visible = true;
      this.feedbackText = `Misi Passing Level ${level}: Arahkan garis biru ke target hijau & tekan X (Passing)!`;
      this.feedbackTone = 'neutral';
    } else if (technique === 'dribbling') {
      const me = this.spawnActor(-24, 0, 'home', 'fwd', '#0ea5e9', '#0f172a', '10', 'Kamu (Dribbler)');
      me.model.ring.visible = true;
      this.activeActor = me;
      this.ballPos.set(-22.8, BALL_RADIUS, 0);
      this.ballOwner = me;

      const gateCount = level === 1 ? 5 : level === 2 ? 6 : level === 3 ? 7 : 6;
      this.obstaclesTotal = gateCount;
      for (let i = 0; i < gateCount; i++) {
        const gx = -15 + i * 6.5;
        const gz =
          level === 1 ? 0 : level === 2 ? (i % 2 === 0 ? -4.5 : 4.5) : Math.sin(i * 1.1) * 6;
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(1.5, 1.9, 28),
          new THREE.MeshBasicMaterial({ color: '#38bdf8', side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(gx, 0.04, gz);
        this.propsGroup.add(ring);
        this.gates.push({ pos: new THREE.Vector3(gx, 0, gz), passed: false, ring });

        // Flanking cones
        if (level >= 2) {
          const c1 = createConeModel();
          c1.position.set(gx, 0, gz - 2.6);
          const c2 = createConeModel();
          c2.position.set(gx, 0, gz + 2.6);
          this.propsGroup.add(c1, c2);
          this.cones.push(new THREE.Vector3(gx, 0, gz - 2.6), new THREE.Vector3(gx, 0, gz + 2.6));
        }
      }

      if (level === 4) {
        // Active defenders patrolling
        this.spawnActor(-4, 2, 'away', 'def', '#ef4444', '#ffffff', '4', 'Bek 1');
        this.spawnActor(10, -2, 'away', 'def', '#ef4444', '#ffffff', '5', 'Bek 2');
      }

      this.feedbackText = `Misi Dribbling Level ${level}: Giring bola melewati semua gerbang biru!`;
      this.feedbackTone = 'neutral';
    } else if (technique === 'heading') {
      this.obstaclesTotal = 3;
      const me = this.spawnActor(28, 0, 'home', 'fwd', '#0ea5e9', '#0f172a', '9', 'Kamu (Striker)');
      me.model.ring.visible = true;
      me.facing = Math.PI / 2;
      this.activeActor = me;

      const coach = this.spawnActor(20, -14, 'coach', 'npc', '#f59e0b', '#0f172a', 'C', 'Pelatih');
      coach.facing = 0.6;

      this.spawnActor(42.5, 0, 'away', 'gk', '#facc15', '#0f172a', '1', 'Kiper');

      this.targetRing.position.set(30, 0.05, 0);
      this.targetRing.visible = true;

      this.headingPhase = 'wait';
      this.headingTimer = 1.4;
      this.ballPos.set(20.6, BALL_RADIUS, -13.2);
      this.feedbackText = `Misi Heading Level ${level}: Utamakan dahi & keselamatan! Bersiap menyambut umpan lambung pelatih...`;
      this.feedbackTone = 'neutral';
    } else if (technique === 'shooting') {
      this.obstaclesTotal = 3;
      const startX = level === 1 ? 26 : level === 2 ? 23 : level === 3 ? 21 : 20;
      const me = this.spawnActor(startX, level === 4 ? -6 : 0, 'home', 'fwd', '#0ea5e9', '#0f172a', '10', 'Kamu (Penembak)');
      me.model.ring.visible = true;
      me.facing = Math.PI / 2;
      this.activeActor = me;
      this.ballPos.set(startX + 1.1, BALL_RADIUS, level === 4 ? -5.5 : 0);
      this.ballOwner = me;

      this.spawnActor(42.8, 0, 'away', 'gk', '#facc15', '#0f172a', '1', 'Penjaga Gawang');

      if (level >= 3) {
        this.spawnActor(31, -1.8, 'away', 'def', '#ef4444', '#ffffff', '4', 'Bek 1');
        this.spawnActor(31, 1.8, 'away', 'def', '#ef4444', '#ffffff', '5', 'Bek 2');
      }

      this.aimLine.visible = true;
      this.feedbackText = `Misi Shooting Level ${level}: Bidik sudut terbuka & tahan KOTAK untuk mengatur kekuatan!`;
      this.feedbackTone = 'neutral';
    }
  }

  private setupStemLab(params: StemLabParams) {
    this.modeTimeLeft = 999;
    const kicker = this.spawnActor(14, 0, 'home', 'fwd', '#0ea5e9', '#0f172a', '10', 'Model STEM');
    kicker.facing = Math.PI / 2;
    this.activeActor = kicker;
    this.ballPos.set(15.2, BALL_RADIUS, 0);
    this.updateStemVisuals(params);
    this.feedbackText = 'Laboratorium 3D STEM Aktif · Ubah parameter di panel bawah untuk melihat simulasi!';
    this.feedbackTone = 'neutral';
  }

  public updateStemVisuals(params: StemLabParams) {
    if (this.mode.kind !== 'stem') return;
    this.visualizersGroup.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      if (mesh.material) {
        if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
        else mesh.material.dispose();
      }
    });
    this.visualizersGroup.clear();
    this.trajectoryLine.visible = false;

    if (params.category === 'science') {
      this.trajectoryLine.visible = true;
      const v0 = (params.kickForceN * 0.045) / BALL_MASS;
      const rad = THREE.MathUtils.degToRad(params.launchAngleDeg);
      const vx = v0 * Math.cos(rad);
      const vy = v0 * Math.sin(rad);
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < 32; i++) {
        const t = i * 0.08;
        const x = 15.2 + vx * t * (1 - params.turfFriction * 0.12 * t);
        const y = Math.max(BALL_RADIUS, BALL_RADIUS + vy * t - 0.5 * GRAVITY * t * t);
        pts.push(new THREE.Vector3(x, y, 0));
      }
      this.trajectoryLine.geometry.setFromPoints(pts);
    } else if (params.category === 'technology') {
      // Goal-line technology laser plane at x = 44
      const laser = new THREE.Mesh(
        new THREE.PlaneGeometry(7.32, 2.44),
        new THREE.MeshBasicMaterial({
          color: '#10b981',
          transparent: true,
          opacity: 0.32,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      laser.rotation.y = Math.PI / 2;
      laser.position.set(44, 1.22, 0);
      this.visualizersGroup.add(laser);
      this.ballPos.set(41.5, BALL_RADIUS, 0);
      this.ballVel.set(7.5, 0, 0);
    } else if (params.category === 'engineering') {
      // Tactical path visualization around defender cones
      [-1.5, 1.5].forEach((zOff) => {
        const c = createConeModel();
        c.position.set(27, 0, zOff);
        this.visualizersGroup.add(c);
      });
      const routePts =
        params.engineeringPath === 'direct'
          ? [new THREE.Vector3(15, 0.12, 0), new THREE.Vector3(44, 0.12, 0)]
          : params.engineeringPath === 'wing_curling'
          ? [
              new THREE.Vector3(15, 0.12, 0),
              new THREE.Vector3(26, 0.12, 7.5),
              new THREE.Vector3(36, 0.12, 4.0),
              new THREE.Vector3(44, 0.12, 1.5),
            ]
          : [
              new THREE.Vector3(15, 0.12, 0),
              new THREE.Vector3(24, 0.12, -5.5),
              new THREE.Vector3(34, 0.12, -2.5),
              new THREE.Vector3(44, 0.12, -1.2),
            ];
      const curve = new THREE.CatmullRomCurve3(routePts);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 32, 0.1, 8, false),
        new THREE.MeshStandardMaterial({
          color: params.engineeringPath === 'direct' ? '#ef4444' : '#10b981',
          emissive: params.engineeringPath === 'direct' ? '#7f1d1d' : '#065f46',
          emissiveIntensity: 0.4,
        })
      );
      this.visualizersGroup.add(tube);
    } else if (params.category === 'mathematics') {
      // Trigonometry shot triangle from ball to both goalposts
      const bx = 44 - params.mathDistanceM;
      this.ballPos.set(bx, BALL_RADIUS, 0);
      if (this.activeActor) {
        this.activeActor.pos.set(bx - 1.1, 0, 0);
      }
      const halfW = params.mathTargetWidthM / 2;
      const triPts = [
        new THREE.Vector3(bx, 0.12, 0),
        new THREE.Vector3(44, 0.12, -halfW),
        new THREE.Vector3(44, 0.12, halfW),
        new THREE.Vector3(bx, 0.12, 0),
      ];
      const triLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(triPts),
        new THREE.LineBasicMaterial({ color: '#38bdf8' })
      );
      this.visualizersGroup.add(triLine);
    }
  }

  public launchStemBallDemo(params: StemLabParams) {
    if (this.mode.kind !== 'stem') return;
    if (this.activeActor) {
      this.activeActor.model.actionType = 'shoot';
      this.activeActor.model.actionTimer = 0.42;
    }
    soundEngine.playKick(0.75);
    if (params.category === 'science') {
      this.ballPos.set(15.2, BALL_RADIUS, 0);
      const v0 = (params.kickForceN * 0.045) / BALL_MASS;
      const rad = THREE.MathUtils.degToRad(params.launchAngleDeg);
      this.ballVel.set(v0 * Math.cos(rad) * 0.52, v0 * Math.sin(rad) * 0.48, 0);
    } else if (params.category === 'technology') {
      this.ballPos.set(39, BALL_RADIUS, 0);
      this.ballVel.set(10, 0, 0);
    } else if (params.category === 'engineering') {
      this.ballPos.set(15.2, BALL_RADIUS, 0);
      const zVel = params.engineeringPath === 'wing_curling' ? 4.8 : params.engineeringPath === 'tiki_taka' ? -4.2 : 0;
      this.ballVel.set(19, 1.5, zVel);
    } else {
      const bx = 44 - params.mathDistanceM;
      this.ballPos.set(bx, BALL_RADIUS, 0);
      this.ballVel.set(24, 2.8, (Math.random() - 0.5) * (params.mathTargetWidthM * 0.6));
    }
  }

  private setupSkillChallenge(difficulty: DifficultyLevel) {
    this.modeTimeLeft = difficulty === 'EASY' ? 95 : difficulty === 'MEDIUM' ? 75 : 60;
    this.skillStage = 1;
    this.obstaclesTotal = 4;
    this.obstaclesCleared = 0;

    const me = this.spawnActor(-28, 0, 'home', 'mid', '#0ea5e9', '#0f172a', '10', 'Kamu');
    me.model.ring.visible = true;
    this.activeActor = me;
    this.ballPos.set(-26.8, BALL_RADIUS, 0);
    this.ballOwner = me;

    // Stage 1 target teammate
    const mate = this.spawnActor(-12, 6, 'home', 'fwd', '#0ea5e9', '#0f172a', '9', 'Rekan Sayap');
    mate.facing = -Math.PI / 2;

    // Stage 2 cones for dribbling
    const coneCount = difficulty === 'EASY' ? 3 : difficulty === 'MEDIUM' ? 4 : 5;
    for (let i = 0; i < coneCount; i++) {
      const cx = -2 + i * 5.2;
      const cz = i % 2 === 0 ? 3.5 : -2.5;
      const c = createConeModel();
      c.position.set(cx, 0, cz);
      this.propsGroup.add(c);
      this.cones.push(new THREE.Vector3(cx, 0, cz));
    }

    // Stage 4 GK
    this.spawnActor(42.5, 0, 'away', 'gk', '#facc15', '#0f172a', '1', 'Kiper');
    if (difficulty !== 'EASY') {
      this.spawnActor(28, 1.5, 'away', 'def', '#ef4444', '#ffffff', '4', 'Bek');
    }

    this.targetRing.position.set(-12, 0.05, 6);
    this.targetRing.visible = true;
    this.aimLine.visible = true;
    this.feedbackText = 'TAHAP 1/4 (PASSING): Oper bola ke rekan di lingkaran hijau (X)!';
    this.feedbackTone = 'neutral';
  }

  private setupMatch(config: MatchConfig) {
    this.modeTimeLeft = 150; // 2.5 min match representing 90'
    const homeColor = config.jerseyColor;
    const awayColor = config.awayColor;

    const is11 = config.format === '11v11';
    const homeFormation: { x: number; z: number; role: SimActor['role']; num: string; name: string }[] = is11
      ? [
          { x: -42.5, z: 0, role: 'gk', num: '1', name: 'Kiper Home' },
          { x: -30, z: -15, role: 'def', num: '2', name: 'Bek Kiri' },
          { x: -32, z: -5, role: 'def', num: '4', name: 'Bek Tengah 1' },
          { x: -32, z: 5, role: 'def', num: '5', name: 'Bek Tengah 2' },
          { x: -30, z: 15, role: 'def', num: '3', name: 'Bek Kanan' },
          { x: -16, z: -12, role: 'mid', num: '8', name: 'Gelandang Kiri' },
          { x: -14, z: 0, role: 'mid', num: '6', name: 'Playmaker' },
          { x: -16, z: 12, role: 'mid', num: '7', name: 'Gelandang Kanan' },
          { x: -4, z: -11, role: 'fwd', num: '11', name: 'Sayap Kiri' },
          { x: -3, z: 0, role: 'fwd', num: '10', name: 'Kapten Striker' },
          { x: -4, z: 11, role: 'fwd', num: '9', name: 'Penyerang Kanan' },
        ]
      : [
          { x: -42.5, z: 0, role: 'gk', num: '1', name: 'Kiper Home' },
          { x: -24, z: -8, role: 'def', num: '4', name: 'Bek Home' },
          { x: -14, z: 8, role: 'mid', num: '8', name: 'Gelandang' },
          { x: -5, z: -4, role: 'fwd', num: '10', name: 'Kapten Kamu' },
          { x: -6, z: 7, role: 'fwd', num: '9', name: 'Striker 9' },
        ];

    const awayFormation: { x: number; z: number; role: SimActor['role']; num: string; name: string }[] = is11
      ? [
          { x: 42.5, z: 0, role: 'gk', num: '1', name: 'Kiper Away' },
          { x: 30, z: -15, role: 'def', num: '2', name: 'Bek Away' },
          { x: 32, z: -5, role: 'def', num: '4', name: 'Bek Away' },
          { x: 32, z: 5, role: 'def', num: '5', name: 'Bek Away' },
          { x: 30, z: 15, role: 'def', num: '3', name: 'Bek Away' },
          { x: 16, z: -12, role: 'mid', num: '8', name: 'Gelandang Away' },
          { x: 14, z: 0, role: 'mid', num: '6', name: 'Gelandang Away' },
          { x: 16, z: 12, role: 'mid', num: '7', name: 'Gelandang Away' },
          { x: 5, z: -11, role: 'fwd', num: '11', name: 'Striker Away' },
          { x: 4, z: 0, role: 'fwd', num: '9', name: 'Striker Away' },
          { x: 5, z: 11, role: 'fwd', num: '10', name: 'Striker Away' },
        ]
      : [
          { x: 42.5, z: 0, role: 'gk', num: '1', name: 'Kiper Away' },
          { x: 24, z: 8, role: 'def', num: '4', name: 'Bek Away' },
          { x: 14, z: -8, role: 'mid', num: '8', name: 'Gelandang Away' },
          { x: 6, z: 3, role: 'fwd', num: '10', name: 'Striker Away' },
          { x: 7, z: -6, role: 'fwd', num: '9', name: 'Striker Away' },
        ];

    homeFormation.forEach((p) => {
      const a = this.spawnActor(
        p.x,
        p.z,
        'home',
        p.role,
        p.role === 'gk' ? '#facc15' : homeColor,
        '#0f172a',
        p.num,
        p.name
      );
      if (p.num === '10') {
        this.activeActor = a;
        a.model.ring.visible = true;
      }
    });

    awayFormation.forEach((p) => {
      this.spawnActor(
        p.x,
        p.z,
        'away',
        p.role,
        p.role === 'gk' ? '#a855f7' : awayColor,
        '#ffffff',
        p.num,
        p.name
      );
    });

    // Referee
    this.spawnActor(0, -14, 'ref', 'npc', '#eab308', '#0f172a', 'R', 'Wasit Utama');

    this.ballPos.set(0, BALL_RADIUS, 0);
    this.promptTriggerTimer = 22;
    this.commentaryText = 'Kick-off! Pertandingan Esperino STEM Cup resmi dimulai!';
    this.feedbackText = 'Kendalikan pemain dengan Analog/WASD · Oper (X) · Tembak (□)';
    this.feedbackTone = 'neutral';
    soundEngine.playWhistle('short');
  }

  private setupResultPodium(jerseyColor: string) {
    const champion = this.spawnActor(0, 0, 'home', 'fwd', jerseyColor, '#0f172a', '10', 'STEM Champion');
    champion.facing = 0;
    champion.model.actionType = 'celebrate';
    this.activeActor = champion;

    const trophy = createTrophyModel();
    trophy.position.set(0, 2.05, 0.35);
    champion.model.torso.add(trophy);
    this.trophyMesh = trophy;

    // Podium disc
    const podium = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.5, 0.25, 32),
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.3, metalness: 0.65 })
    );
    podium.position.set(0, 0.125, 0);
    this.propsGroup.add(podium);

    // Golden celebration confetti instanced mesh
    const count = 90;
    const confGeo = new THREE.BoxGeometry(0.14, 0.02, 0.22);
    const confMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, metalness: 0.5 });
    const conf = new THREE.InstancedMesh(confGeo, confMat, count);
    const palette = [new THREE.Color('#fbbf24'), new THREE.Color('#38bdf8'), new THREE.Color('#10b981')];
    for (let i = 0; i < count; i++) {
      _dummyObj.position.set((Math.random() - 0.5) * 14, 1 + Math.random() * 8, (Math.random() - 0.5) * 14);
      _dummyObj.rotation.set(Math.random() * 3, Math.random() * 3, 0);
      _dummyObj.updateMatrix();
      conf.setMatrixAt(i, _dummyObj.matrix);
      conf.setColorAt(i, palette[i % palette.length]);
    }
    conf.instanceMatrix.needsUpdate = true;
    if (conf.instanceColor) conf.instanceColor.needsUpdate = true;
    conf.frustumCulled = false;
    this.propsGroup.add(conf);
    this.confettiMesh = conf;
    soundEngine.playCrowdCheer('goal');
  }

  public resolveHeadingDecision(isSafeOptimal: boolean, reason: string) {
    if (this.mode.kind === 'training' && this.mode.technique === 'heading') {
      this.attempts++;
      if (isSafeOptimal) {
        this.successes++;
        this.obstaclesCleared++;
        this.score += 220;
        this.feedbackText = `Hebat! ${reason}`;
        this.feedbackTone = 'success';
        soundEngine.playSuccessFanfare();
        if (this.activeActor) {
          this.activeActor.model.actionType = 'head';
          this.activeActor.model.actionTimer = 0.42;
        }
        this.ballVel.set(16, 4.5, 0);
        this.callbacks.onTechniqueEvent?.({ metric: 'headers', count: 1 });
      } else {
        this.feedbackText = `Perhatikan Keselamatan! ${reason}`;
        this.feedbackTone = 'warning';
        soundEngine.playErrorCue();
      }
      this.headingPhase = 'done';
      this.headingTimer = 2.0;

      if (this.obstaclesCleared >= this.obstaclesTotal) {
        this.finishTrainingMission();
      }
      this.emitHudTelemetry();
    } else if (this.mode.kind === 'skill_challenge' && this.skillStage === 3) {
      if (isSafeOptimal) {
        this.score += 300;
        this.obstaclesCleared = 3;
        this.skillStage = 4;
        this.callbacks.onTechniqueEvent?.({ metric: 'headers', count: 1 });
        this.feedbackText = 'TAHAP 4/4 (SHOOTING): Kendalikan bola & tembak ke gawang (□)!';
        this.feedbackTone = 'success';
        soundEngine.playSuccessFanfare();
        this.ballPos.set(22, BALL_RADIUS, 0);
        this.ballVel.set(0, 0, 0);
        if (this.activeActor) {
          this.activeActor.pos.set(20.8, 0, 0);
          this.ballOwner = this.activeActor;
        }
      } else {
        this.score = Math.max(0, this.score - 50);
        this.feedbackText = `Kurang aman! ${reason} Lanjut ke tahap Shooting!`;
        this.feedbackTone = 'warning';
        this.skillStage = 4;
        this.ballPos.set(22, BALL_RADIUS, 0);
        this.ballVel.set(0, 0, 0);
        if (this.activeActor) {
          this.activeActor.pos.set(20.8, 0, 0);
          this.ballOwner = this.activeActor;
        }
      }
      this.emitHudTelemetry();
    }
  }

  public resolveTacticalPrompt(isOptimal: boolean, feedback: string) {
    this.activeTacticalPromptId = null;
    this.paused = false;
    if (isOptimal) {
      this.score += 180;
      this.feedbackText = feedback;
      this.feedbackTone = 'success';
      soundEngine.playSuccessFanfare();
      if (this.activeActor) {
        this.ballVel.set(18, 2.5, (Math.random() - 0.5) * 3);
      }
    } else {
      this.feedbackText = feedback;
      this.feedbackTone = 'warning';
      soundEngine.playErrorCue();
    }
    this.emitHudTelemetry();
  }

  public triggerAction(action: ControlAction, heldPower = 0.65) {
    if (this.paused || !this.activeActor) return;

    if (action === 'switch' && this.mode.kind === 'match') {
      // Switch to closest home outfield player to the ball
      const candidates = this.actors.filter(
        (a) => a.team === 'home' && a.role !== 'gk' && a !== this.activeActor
      );
      if (candidates.length > 0) {
        candidates.sort((a, b) => a.pos.distanceToSquared(this.ballPos) - b.pos.distanceToSquared(this.ballPos));
        this.activeActor.model.ring.visible = false;
        this.activeActor = candidates[0];
        this.activeActor.model.ring.visible = true;
        soundEngine.playUiClick();
      }
      return;
    }

    const me = this.activeActor;
    const distToBall = me.pos.distanceTo(this.ballPos);

    // Heading contact in heading mode
    if (this.mode.kind === 'training' && this.mode.technique === 'heading') {
      if (this.headingPhase === 'incoming' && distToBall < 4.5 && this.ballPos.y > 0.45) {
        me.model.actionType = 'head';
        me.model.actionTimer = 0.42;
        const aimX = Math.sin(me.facing);
        const aimZ = Math.cos(me.facing);
        this.ballVel.set(Math.max(10, aimX * 16 + 10), 4.2, aimZ * 10);
        this.attempts++;
        this.successes++;
        this.obstaclesCleared++;
        this.score += 220;
        this.feedbackText = 'Sundulan dahi presisi! Bola terarah aman ke target.';
        this.feedbackTone = 'success';
        soundEngine.playKick(0.5);
        soundEngine.playCrowdCheer('mild');
        this.headingPhase = 'done';
        this.headingTimer = 2.0;
        this.callbacks.onTechniqueEvent?.({ metric: 'headers', count: 1 });
        if (this.obstaclesCleared >= this.obstaclesTotal) {
          this.finishTrainingMission();
        }
      }
      return;
    }

    if (distToBall > 2.65) return;

    // Direction of kick: input direction if pressed, else player's current facing
    let dirX = Math.sin(me.facing);
    let dirZ = Math.cos(me.facing);
    if (Math.hypot(this.input.moveX, this.input.moveY) > 0.15) {
      const len = Math.hypot(this.input.moveX, this.input.moveY);
      dirX = this.input.moveX / len;
      dirZ = this.input.moveY / len;
      me.facing = Math.atan2(dirX, dirZ);
    }

    this.ballOwner = null;
    this.lastTouchTeam = 'home';

    if (action === 'pass' || action === 'through' || action === 'lob') {
      me.model.actionType = 'pass';
      me.model.actionTimer = 0.36;
      const speed = action === 'through' ? 21 : action === 'lob' ? 16 : 16.5;
      const loft = action === 'lob' ? 7.5 : 0.6;
      this.ballVel.set(dirX * speed, loft, dirZ * speed);
      soundEngine.playKick(action === 'lob' ? 0.65 : 0.45);
      this.attempts++;

      if (this.mode.kind === 'training' && this.mode.technique === 'passing') {
        this.feedbackText = 'Bola meluncur! Amati lintasan menuju target.';
        this.feedbackTone = 'neutral';
      } else if (this.mode.kind === 'match') {
        this.callbacks.onTechniqueEvent?.({ metric: 'passes', count: 1 });
      }
    } else if (action === 'shoot') {
      me.model.actionType = 'shoot';
      me.model.actionTimer = 0.42;
      const pwr = THREE.MathUtils.clamp(heldPower, 0.3, 1.0);
      const speed = 18 + pwr * 18;
      const loft = 2.2 + pwr * 5.2;
      this.ballVel.set(dirX * speed, loft, dirZ * speed);
      this.ballSpin.set(0, (Math.random() - 0.5) * 4, 0);
      soundEngine.playKick(pwr);
      this.attempts++;

      if (this.mode.kind === 'training' && this.mode.technique === 'shooting') {
        this.closeUpTimer = 1.1;
      }
    }
  }

  private finishTrainingMission() {
    if (this.missionEnded) return;
    this.missionEnded = true;
    const acc = this.attempts > 0 ? Math.min(100, Math.round((this.successes / this.attempts) * 100)) : 85;
    const stars: 1 | 2 | 3 = acc >= 85 && this.score >= 550 ? 3 : acc >= 65 ? 2 : 1;
    soundEngine.playSuccessFanfare();
    soundEngine.playCrowdCheer('goal');
    this.callbacks.onMissionComplete({
      score: Math.max(300, this.score),
      accuracy: acc,
      stars,
      detail: `Menyelesaikan ${this.obstaclesCleared}/${this.obstaclesTotal} target latihan dengan akurasi ${acc}%.`,
    });
  }

  private tick = () => {
    if (this.disposed) return;

    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    const elapsed = this.clock.elapsedTime;

    if (!this.paused) {
      this.updateSimulation(dt, elapsed);
    }

    this.updateCamera(dt, elapsed);
    this.animateCrowd(elapsed);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext | null;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = requestAnimationFrame(cb);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateSimulation(dt: number, elapsed: number) {
    this.elapsedModeTime += dt;
    if (this.goalCelebrateTimer > 0) this.goalCelebrateTimer -= dt;
    if (this.closeUpTimer > 0) this.closeUpTimer -= dt;
    if (this.crowdExciteTimer > 0) this.crowdExciteTimer -= dt;

    // Intro warmup animation
    if (this.mode.kind === 'intro') {
      this.actors.forEach((a, idx) => {
        const ang = elapsed * 0.45 + idx * ((Math.PI * 2) / this.actors.length);
        const rad = 11 + (idx % 2) * 4;
        const nx = Math.cos(ang) * rad;
        const nz = Math.sin(ang) * rad;
        a.facing = Math.atan2(nx - a.pos.x, nz - a.pos.z);
        a.pos.set(nx, 0, nz);
        a.model.root.rotation.y = a.facing;
        animatePlayerPose(a.model, 0.55, dt, elapsed);
      });
      this.ballBundle.mesh.rotation.y += dt * 0.8;
      return;
    }

    // Result podium celebration
    if (this.mode.kind === 'result') {
      if (this.activeActor) {
        animatePlayerPose(this.activeActor.model, 0, dt, elapsed);
        this.activeActor.model.root.rotation.y = Math.sin(elapsed * 0.7) * 0.35;
      }
      if (this.confettiMesh) {
        for (let i = 0; i < this.confettiMesh.count; i++) {
          this.confettiMesh.getMatrixAt(i, _dummyObj.matrix);
          _dummyObj.matrix.decompose(_dummyObj.position, _dummyObj.quaternion, _dummyObj.scale);
          _dummyObj.position.y -= dt * (1.2 + (i % 4) * 0.3);
          if (_dummyObj.position.y < 0.1) _dummyObj.position.y = 8.5;
          _dummyObj.rotation.x += dt * 2.5;
          _dummyObj.rotation.z += dt * 1.9;
          _dummyObj.updateMatrix();
          this.confettiMesh.setMatrixAt(i, _dummyObj.matrix);
        }
        this.confettiMesh.instanceMatrix.needsUpdate = true;
      }
      return;
    }

    // Countdown timer for timed modes
    if (this.mode.kind === 'training' || this.mode.kind === 'skill_challenge' || this.mode.kind === 'match') {
      this.modeTimeLeft = Math.max(0, this.modeTimeLeft - dt);
      if (this.modeTimeLeft <= 0) {
        if (this.mode.kind === 'match') {
          this.paused = true;
          soundEngine.playWhistle('fulltime');
          this.callbacks.onMatchEnd({
            homeGoals: this.homeGoals,
            awayGoals: this.awayGoals,
            score: this.score + this.homeGoals * 250,
          });
          return;
        } else if (this.mode.kind === 'skill_challenge') {
          this.paused = true;
          this.callbacks.onSkillChallengeEnd({
            score: this.score,
            timeUsed: this.elapsedModeTime,
            success: this.obstaclesCleared >= 3,
          });
          return;
        } else if (this.mode.kind === 'training' && !this.missionEnded) {
          this.finishTrainingMission();
          return;
        }
      }
    }

    // Active player movement
    if (this.activeActor && this.mode.kind !== 'stem') {
      const me = this.activeActor;
      const mag = Math.min(1, Math.hypot(this.input.moveX, this.input.moveY));
      const isSprinting = this.input.sprint && this.stamina > 5 && mag > 0.1;
      if (isSprinting) this.stamina = Math.max(0, this.stamina - dt * 22);
      else this.stamina = Math.min(100, this.stamina + dt * 14);

      const maxSpeed = isSprinting ? 11.2 : 7.4;
      if (mag > 0.08) {
        const vx = (this.input.moveX / Math.max(1, mag)) * mag * maxSpeed;
        const vz = (this.input.moveY / Math.max(1, mag)) * mag * maxSpeed;
        me.vel.set(vx, 0, vz);
        me.facing = Math.atan2(vx, vz);
      } else {
        me.vel.multiplyScalar(0.8);
      }

      me.pos.addScaledVector(me.vel, dt);
      me.pos.x = THREE.MathUtils.clamp(me.pos.x, -PITCH_HALF_X, PITCH_HALF_X);
      me.pos.z = THREE.MathUtils.clamp(me.pos.z, -PITCH_HALF_Z, PITCH_HALF_Z);
      me.model.root.rotation.y = me.facing;

      const speedRatio = me.vel.length() / 11.2;
      animatePlayerPose(me.model, speedRatio, dt, elapsed);

      // Dribble ball tether when near foot & ball moving slow
      if (
        me.pos.distanceTo(this.ballPos) < 1.35 &&
        this.ballPos.y < 0.7 &&
        this.ballVel.length() < 11
      ) {
        this.ballOwner = me;
        const aheadX = me.pos.x + Math.sin(me.facing) * 0.78;
        const aheadZ = me.pos.z + Math.cos(me.facing) * 0.78;
        this.ballPos.x = THREE.MathUtils.lerp(this.ballPos.x, aheadX, 0.38);
        this.ballPos.z = THREE.MathUtils.lerp(this.ballPos.z, aheadZ, 0.38);
        this.ballVel.copy(me.vel).multiplyScalar(0.85);
      } else if (this.ballOwner === me) {
        this.ballOwner = null;
      }
    }

    // Update AI & NPC actors
    this.updateAiActors(dt, elapsed);

    // Update Ball Physics (Projectile + Turf Friction + Bounce + Goal Checks)
    this.updateBallPhysics(dt);

    // Mode-specific gameplay checks
    this.updateModeLogic(dt);

    // Update aim line for passing / shooting
    if (this.aimLine.visible && this.activeActor) {
      const me = this.activeActor;
      let dx = Math.sin(me.facing);
      let dz = Math.cos(me.facing);
      if (Math.hypot(this.input.moveX, this.input.moveY) > 0.15) {
        const l = Math.hypot(this.input.moveX, this.input.moveY);
        dx = this.input.moveX / l;
        dz = this.input.moveY / l;
      }
      const lineLen = this.mode.kind === 'training' && this.mode.technique === 'shooting' ? 14 : 18;
      this.aimLine.geometry.setFromPoints([
        new THREE.Vector3(this.ballPos.x, 0.08, this.ballPos.z),
        new THREE.Vector3(this.ballPos.x + dx * lineLen, 0.08, this.ballPos.z + dz * lineLen),
      ]);
      this.aimLine.computeLineDistances();
    }

    this.syncBallMesh();

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.09) {
      this.hudEmitAccum = 0;
      this.emitHudTelemetry();
    }
  }

  private updateAiActors(dt: number, elapsed: number) {
    const diffMult =
      this.mode.kind === 'match'
        ? this.mode.config.difficulty === 'HARD'
          ? 1.15
          : this.mode.config.difficulty === 'MEDIUM'
          ? 0.92
          : 0.7
        : this.mode.kind === 'skill_challenge'
        ? this.mode.difficulty === 'HARD'
          ? 1.1
          : 0.85
        : 0.85;

    for (const actor of this.actors) {
      if (actor === this.activeActor) continue;

      if (actor.role === 'gk') {
        // Track ball Z along goal line
        const targetZ = THREE.MathUtils.clamp(this.ballPos.z * 0.72, -GOAL_HALF_W + 0.6, GOAL_HALF_W - 0.6);
        const speed = 5.4 * diffMult;
        const dz = targetZ - actor.pos.z;
        if (Math.abs(dz) > 0.15) {
          actor.vel.z = Math.sign(dz) * Math.min(speed, Math.abs(dz) * 5);
          actor.pos.z += actor.vel.z * dt;
        } else {
          actor.vel.z = 0;
        }
        actor.facing = actor.pos.x > 0 ? -Math.PI / 2 : Math.PI / 2;
        actor.model.root.rotation.y = actor.facing;
        animatePlayerPose(actor.model, Math.abs(actor.vel.z) / 8, dt, elapsed);

        // GK save collision
        if (actor.pos.distanceTo(this.ballPos) < 1.25 && this.ballPos.y < 2.2) {
          const clearDir = actor.pos.x > 0 ? -1 : 1;
          this.ballVel.set(clearDir * 14, 3.5, (Math.random() - 0.5) * 9);
          actor.model.actionType = 'pass';
          actor.model.actionTimer = 0.35;
          soundEngine.playKick(0.55);
          this.feedbackText = 'Penjaga gawang menepis bola! Bidik sudut yang lebih jauh.';
          this.feedbackTone = 'warning';
        }
        continue;
      }

      if (actor.team === 'ref') {
        _v1.set(this.ballPos.x * 0.7, 0, Math.min(20, this.ballPos.z - 8));
        _v2.subVectors(_v1, actor.pos);
        if (_v2.length() > 1.5) {
          _v2.normalize().multiplyScalar(5.5);
          actor.pos.addScaledVector(_v2, dt);
          actor.facing = Math.atan2(_v2.x, _v2.z);
          actor.model.root.rotation.y = actor.facing;
          animatePlayerPose(actor.model, 0.5, dt, elapsed);
        } else {
          animatePlayerPose(actor.model, 0, dt, elapsed);
        }
        continue;
      }

      // Training Level 4 moving teammate
      if (this.mode.kind === 'training' && this.mode.technique === 'passing' && this.mode.level === 4 && actor.team === 'home') {
        const phaseOffset = actor.homeAnchor.z > 0 ? Math.PI : 0;
        const zTarget = actor.homeAnchor.z * 0.5 + Math.sin(elapsed * 1.4 + phaseOffset) * 8;
        actor.vel.set(0, 0, (zTarget - actor.pos.z) * 2.2);
        actor.pos.z = THREE.MathUtils.clamp(actor.pos.z + actor.vel.z * dt, -24, 24);
        actor.facing = actor.vel.z >= 0 ? 0 : Math.PI;
        actor.model.root.rotation.y = actor.facing;
        animatePlayerPose(actor.model, Math.min(1, Math.abs(actor.vel.z) / 7), dt, elapsed);
        continue;
      }

      // Training Level 4 dribbling defender patrol
      if (
        (this.mode.kind === 'training' && this.mode.technique === 'dribbling' && this.mode.level === 4) ||
        (this.mode.kind === 'skill_challenge' && actor.team === 'away')
      ) {
        const dz = Math.sin(elapsed * 2.1 + actor.homeAnchor.x) * 6.5;
        const targetZ = actor.homeAnchor.z + dz;
        actor.vel.set(0, 0, (targetZ - actor.pos.z) * 3);
        actor.pos.z += actor.vel.z * dt;
        actor.facing = -Math.PI / 2;
        actor.model.root.rotation.y = actor.facing;
        animatePlayerPose(actor.model, 0.6, dt, elapsed);

        if (actor.pos.distanceTo(this.ballPos) < 1.15 && this.activeActor && this.ballVel.x > -4) {
          // Tackle pushback
          this.ballVel.set(-9, 1, (Math.random() - 0.5) * 6);
          this.ballOwner = null;
          this.feedbackText = 'Bola tersentuh bek! Ubah arah gerak lebih cepat!';
          this.feedbackTone = 'warning';
          soundEngine.playKick(0.35);
        }
        continue;
      }

      // Match mode AI
      if (this.mode.kind === 'match') {
        const distBall = actor.pos.distanceTo(this.ballPos);
        const isAway = actor.team === 'away';
        if (distBall < 14) {
          _v1.subVectors(this.ballPos, actor.pos);
          _v1.y = 0;
          const len = _v1.length();
          if (len > 0.6) {
            _v1.normalize().multiplyScalar((isAway ? 6.2 : 5.8) * diffMult);
            actor.pos.addScaledVector(_v1, dt);
            actor.facing = Math.atan2(_v1.x, _v1.z);
            actor.model.root.rotation.y = actor.facing;
            animatePlayerPose(actor.model, 0.65, dt, elapsed);
          }
          // AI kick if close to ball (with actionTimer cooldown)
          if (
            len < 1.1 &&
            this.ballPos.y < 0.8 &&
            this.ballOwner !== this.activeActor &&
            actor.model.actionTimer <= 0
          ) {
            actor.model.actionType = 'shoot';
            actor.model.actionTimer = 0.42;
            const goalX = isAway ? -44 : 44;
            _v2.set(goalX - this.ballPos.x, 0, (Math.random() - 0.5) * 8 - this.ballPos.z).normalize();
            const spd = isAway ? 15 * diffMult : 14;
            this.ballVel.set(_v2.x * spd, 1.8, _v2.z * spd);
            this.lastTouchTeam = isAway ? 'away' : 'home';
            this.ballOwner = null;
            soundEngine.playKick(0.5);
          }
        } else {
          // Return smoothly toward tactical anchor shifted by ball
          _v1.set(
            THREE.MathUtils.clamp(actor.homeAnchor.x + this.ballPos.x * 0.32, -40, 40),
            0,
            THREE.MathUtils.clamp(actor.homeAnchor.z + this.ballPos.z * 0.25, -26, 26)
          );
          _v2.subVectors(_v1, actor.pos);
          if (_v2.length() > 0.9) {
            _v2.normalize().multiplyScalar(4.8);
            actor.pos.addScaledVector(_v2, dt);
            actor.facing = Math.atan2(_v2.x, _v2.z);
            actor.model.root.rotation.y = actor.facing;
            animatePlayerPose(actor.model, 0.45, dt, elapsed);
          } else {
            animatePlayerPose(actor.model, 0, dt, elapsed);
          }
        }
        continue;
      }

      animatePlayerPose(actor.model, 0, dt, elapsed);
    }
  }

  private updateBallPhysics(dt: number) {
    if (this.ballOwner) return;

    // Gravity
    if (this.ballPos.y > BALL_RADIUS || this.ballVel.y > 0) {
      this.ballVel.y -= GRAVITY * dt;
    }

    this.ballPos.addScaledVector(this.ballVel, dt);

    // Ground bounce & grass friction
    if (this.ballPos.y <= BALL_RADIUS) {
      this.ballPos.y = BALL_RADIUS;
      if (this.ballVel.y < -1.4) {
        this.ballVel.y = -this.ballVel.y * 0.52;
      } else {
        this.ballVel.y = 0;
      }
      const friction =
        this.mode.kind === 'stem' ? 1 - this.mode.params.turfFriction * dt * 2.2 : 1 - 1.35 * dt;
      this.ballVel.x *= Math.max(0.5, friction);
      this.ballVel.z *= Math.max(0.5, friction);
    } else {
      // Air drag
      this.ballVel.x *= 1 - 0.16 * dt;
      this.ballVel.z *= 1 - 0.16 * dt;
    }

    // Cone collisions
    for (const c of this.cones) {
      const dx = this.ballPos.x - c.x;
      const dz = this.ballPos.z - c.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.58 && this.ballPos.y < 0.7) {
        const nx = dx / Math.max(0.01, dist);
        const nz = dz / Math.max(0.01, dist);
        this.ballPos.x = c.x + nx * 0.6;
        this.ballPos.z = c.z + nz * 0.6;
        this.ballVel.x = nx * 5.5;
        this.ballVel.z = nz * 5.5;
        if (this.mode.kind === 'training' && this.mode.technique === 'passing') {
          this.feedbackText = 'Bola menyentuh cone! Geser posisi untuk membuka sudut jalur.';
          this.feedbackTone = 'warning';
        }
      }
    }

    // Check Goal Scoring (X > 44 or X < -44 within goal mouth)
    if (Math.abs(this.ballPos.z) < GOAL_HALF_W && this.ballPos.y < GOAL_HEIGHT) {
      if (this.ballPos.x > 44.1 && this.ballPos.x < 46.5) {
        this.handleGoalScored('home');
      } else if (this.ballPos.x < -44.1 && this.ballPos.x > -46.5) {
        this.handleGoalScored('away');
      }
    }

    // Pitch perimeter bounce (keep gameplay flowing smoothly in stadium)
    if (this.ballPos.x > PITCH_HALF_X + 2) {
      this.ballPos.x = PITCH_HALF_X + 1.8;
      this.ballVel.x *= -0.45;
    } else if (this.ballPos.x < -PITCH_HALF_X - 2) {
      this.ballPos.x = -PITCH_HALF_X - 1.8;
      this.ballVel.x *= -0.45;
    }
    if (this.ballPos.z > PITCH_HALF_Z) {
      this.ballPos.z = PITCH_HALF_Z - 0.2;
      this.ballVel.z *= -0.5;
    } else if (this.ballPos.z < -PITCH_HALF_Z) {
      this.ballPos.z = -PITCH_HALF_Z + 0.2;
      this.ballVel.z *= -0.5;
    }
  }

  private handleGoalScored(side: 'home' | 'away') {
    if (this.goalCelebrateTimer > 0) return;
    this.goalCelebrateTimer = 2.2;
    this.crowdExciteTimer = 2.8;
    soundEngine.playWhistle('short');
    soundEngine.playCrowdCheer('goal');

    if (this.mode.kind === 'training' && this.mode.technique === 'shooting') {
      if (side === 'home') {
        this.successes++;
        this.obstaclesCleared++;
        this.score += 260;
        this.feedbackText = 'GOOOOL! Sudut tembak & energi kinetik sangat akurat!';
        this.feedbackTone = 'goal';
        this.closeUpTimer = 1.6;
        this.callbacks.onTechniqueEvent?.({ metric: 'goals', count: 1 });
        // Reset ball for next shot
        window.setTimeout(() => {
          if (this.disposed || this.mode.kind !== 'training' || this.mode.technique !== 'shooting' || this.missionEnded) return;
          const startX = this.mode.level === 1 ? 26 : 21;
          this.ballPos.set(startX + 1.1, BALL_RADIUS, (Math.random() - 0.5) * 4);
          this.ballVel.set(0, 0, 0);
          if (this.activeActor) {
            this.activeActor.pos.set(startX, 0, this.ballPos.z);
            this.ballOwner = this.activeActor;
          }
          if (this.obstaclesCleared >= this.obstaclesTotal) {
            this.finishTrainingMission();
          }
        }, 1200);
      }
      return;
    }

    if (this.mode.kind === 'skill_challenge' && this.skillStage === 4 && side === 'home') {
      this.score += 450;
      this.obstaclesCleared = 4;
      this.feedbackText = 'GOOOOL! Rangkaian Skill Challenge Selesai!';
      this.feedbackTone = 'goal';
      this.paused = true;
      this.callbacks.onTechniqueEvent?.({ metric: 'goals', count: 1 });
      this.callbacks.onSkillChallengeEnd({
        score: this.score,
        timeUsed: this.elapsedModeTime,
        success: true,
      });
      return;
    }

    if (this.mode.kind === 'match') {
      if (side === 'home') {
        this.homeGoals++;
        this.score += 300;
        this.commentaryText = 'GOOOOL! Tembakan indah dari timmu menggetarkan jala gawang!';
        this.feedbackTone = 'goal';
        this.callbacks.onTechniqueEvent?.({ metric: 'goals', count: 1 });
      } else {
        this.awayGoals++;
        this.commentaryText = 'Lawan mencetak gol! Atur ulang formasi dan tingkatkan penguasaan bola!';
        this.feedbackTone = 'warning';
      }
      this.feedbackText = this.commentaryText;
      this.ballOwner = null;
      this.ballPos.set(0, BALL_RADIUS, 0);
      this.ballVel.set(0, 0, 0);
      this.actors.forEach((a) => a.pos.copy(a.homeAnchor));
    }
  }

  private updateModeLogic(dt: number) {
    // Passing targets check
    if (this.mode.kind === 'training' && this.mode.technique === 'passing') {
      for (const t of this.targets) {
        // Keep target aligned with its assigned moving teammate in Level 4
        if (t.mate && this.mode.level === 4) {
          t.pos.copy(t.mate.pos);
          t.mesh.position.set(t.mate.pos.x, 0.04, t.mate.pos.z);
        }

        if (this.ballPos.distanceTo(t.pos) < t.radius && this.ballVel.length() > 1.0) {
          this.successes++;
          this.obstaclesCleared++;
          this.score += 175;
          this.crowdExciteTimer = 1.2;
          this.ballResetTimer = 0;
          soundEngine.playSuccessFanfare();
          soundEngine.playCrowdCheer('mild');
          this.feedbackText = `Operan Akurat! (${this.obstaclesCleared}/${this.obstaclesTotal})`;
          this.feedbackTone = 'success';
          this.callbacks.onTechniqueEvent?.({ metric: 'passes', count: 1 });

          // Reset ball back to player
          if (this.activeActor) {
            this.ballPos.set(this.activeActor.pos.x + 1.1, BALL_RADIUS, this.activeActor.pos.z);
            this.ballVel.set(0, 0, 0);
            this.ballOwner = this.activeActor;
          }
          if (this.obstaclesCleared >= this.obstaclesTotal) {
            this.finishTrainingMission();
          }
          break;
        }
      }

      // Auto-return ball if a missed pass stops far from player
      if (!this.ballOwner && this.activeActor && this.ballPos.distanceTo(this.activeActor.pos) > 3.0 && this.ballVel.length() < 1.2) {
        this.ballResetTimer += dt;
        if (this.ballResetTimer >= 0.85) {
          this.ballResetTimer = 0;
          this.ballPos.set(this.activeActor.pos.x + 1.1, BALL_RADIUS, this.activeActor.pos.z);
          this.ballVel.set(0, 0, 0);
          this.ballOwner = this.activeActor;
          this.feedbackText = 'Operan meleset! Bola dikembalikan — atur ulang arah & tekan X.';
          this.feedbackTone = 'warning';
        }
      } else {
        this.ballResetTimer = 0;
      }
    }

    // Shooting training: auto-return ball after save/miss so player can shoot again smoothly
    if (this.mode.kind === 'training' && this.mode.technique === 'shooting' && this.goalCelebrateTimer <= 0 && !this.missionEnded) {
      if (!this.ballOwner && this.activeActor && this.ballPos.distanceTo(this.activeActor.pos) > 3.5 && (this.ballVel.length() < 1.4 || this.ballPos.x > 44.3)) {
        this.ballResetTimer += dt;
        if (this.ballResetTimer >= 1.1) {
          this.ballResetTimer = 0;
          const startX = this.mode.level === 1 ? 26 : 21;
          this.ballPos.set(startX + 1.1, BALL_RADIUS, (Math.random() - 0.5) * 4);
          this.ballVel.set(0, 0, 0);
          this.activeActor.pos.set(startX, 0, this.ballPos.z);
          this.ballOwner = this.activeActor;
          this.feedbackText = 'Bola siap kembali! Amati posisi kiper & tembak ke sudut terbuka!';
          this.feedbackTone = 'neutral';
        }
      } else {
        this.ballResetTimer = 0;
      }
    }

    // Dribbling gates check
    if (this.mode.kind === 'training' && this.mode.technique === 'dribbling') {
      for (const g of this.gates) {
        if (!g.passed && this.ballPos.distanceTo(g.pos) < 1.85) {
          g.passed = true;
          (g.ring.material as THREE.MeshBasicMaterial).color.set('#10b981');
          this.obstaclesCleared++;
          this.successes++;
          this.attempts++;
          this.score += 140;
          soundEngine.playUiConfirm();
          this.callbacks.onTechniqueEvent?.({ metric: 'dribbles', count: 1 });
          this.feedbackText = `Gerbang ${this.obstaclesCleared}/${this.obstaclesTotal} terlewati!`;
          this.feedbackTone = 'success';
          if (this.obstaclesCleared >= this.obstaclesTotal) {
            this.finishTrainingMission();
          }
        }
      }
    }

    // Heading coach lob & decision flow
    if (this.mode.kind === 'training' && this.mode.technique === 'heading') {
      if (this.headingPhase === 'wait') {
        this.headingTimer -= dt;
        if (this.headingTimer <= 0) {
          if (this.mode.level === 1 || this.mode.level === 4) {
            // Safe tactical decision prompt rather than excessive physical collision
            this.headingPhase = 'decision';
            this.feedbackText = 'Amati bola lambung & pilih teknik / keputusan heading yang aman!';
            this.feedbackTone = 'neutral';
          } else {
            // Lob aerial ball accurately toward target ring (30, 1.55, 0)
            this.headingPhase = 'incoming';
            this.headingFlightTimer = 0;
            this.ballPos.set(20.6, 0.9, -13.2);
            this.ballVel.set(7.25, 7.55, 10.2);
            soundEngine.playKick(0.55);
            this.feedbackText = 'Bola melambung menuju cincin hijau! Tekan KOTAK/X saat bola tiba!';
            this.feedbackTone = 'neutral';
          }
        }
      } else if (this.headingPhase === 'incoming') {
        this.headingFlightTimer += dt;
        // If ball touches ground after flight without being headed, reset lob so mission never softlocks
        if (this.headingFlightTimer > 0.7 && this.ballPos.y <= BALL_RADIUS + 0.08 && this.ballVel.y <= 0.1) {
          this.headingPhase = 'wait';
          this.headingTimer = 1.2;
          this.ballPos.set(20.6, BALL_RADIUS, -13.2);
          this.ballVel.set(0, 0, 0);
          this.feedbackText = 'Bola terlewat! Bersiap menyambut umpan lambung pelatih berikutnya...';
          this.feedbackTone = 'warning';
        }
      } else if (this.headingPhase === 'done') {
        this.headingTimer -= dt;
        if (this.headingTimer <= 0 && !this.missionEnded) {
          this.headingPhase = 'wait';
          this.headingTimer = 1.0;
          this.ballPos.set(20.6, BALL_RADIUS, -13.2);
          this.ballVel.set(0, 0, 0);
        }
      }
    }

    // Skill Challenge 4-Stage progression
    if (this.mode.kind === 'skill_challenge') {
      if (this.skillStage === 1) {
        const mate = this.actors.find((a) => a.team === 'home' && a !== this.activeActor);
        if (mate && this.ballPos.distanceTo(mate.pos) < 2.2) {
          this.score += 250;
          this.obstaclesCleared = 1;
          this.skillStage = 2;
          this.callbacks.onTechniqueEvent?.({ metric: 'passes', count: 1 });
          this.targetRing.position.set(20, 0.05, 0);
          if (this.activeActor) {
            this.activeActor.pos.set(-6, 0, 0);
            this.ballPos.set(-4.8, BALL_RADIUS, 0);
            this.ballVel.set(0, 0, 0);
            this.ballOwner = this.activeActor;
          }
          soundEngine.playSuccessFanfare();
          this.feedbackText = 'TAHAP 2/4 (DRIBBLING): Giring bola melewati deretan cone menuju lingkaran hijau!';
          this.feedbackTone = 'success';
        }
      } else if (this.skillStage === 2) {
        if (this.ballPos.x >= 18) {
          this.score += 250;
          this.obstaclesCleared = 2;
          this.skillStage = 3;
          this.callbacks.onTechniqueEvent?.({ metric: 'dribbles', count: 3 });
          this.targetRing.visible = false;
          this.ballVel.set(0, 0, 0);
          soundEngine.playSuccessFanfare();
          this.feedbackText = 'TAHAP 3/4 (HEADING): Bola lambung datang! Pilih keputusan sundulan aman!';
          this.feedbackTone = 'neutral';
        }
      }
    }

    // Match Tactical STEM Decision Moment
    if (this.mode.kind === 'match' && !this.activeTacticalPromptId) {
      this.promptTriggerTimer -= dt;
      if (this.promptTriggerTimer <= 0) {
        this.promptTriggerTimer = 38;
        const nextPrompt = TACTICAL_PROMPTS[Math.floor(Math.random() * TACTICAL_PROMPTS.length)];
        this.activeTacticalPromptId = nextPrompt.id;
        this.paused = true;
        soundEngine.playWhistle('double');
      }
    }
  }

  private syncBallMesh() {
    this.ballBundle.group.position.set(this.ballPos.x, 0, this.ballPos.z);
    this.ballBundle.mesh.position.y = this.ballPos.y;
    const speed = this.ballVel.length();
    if (speed > 0.1) {
      this.ballBundle.mesh.rotation.z -= (this.ballVel.x * 0.035);
      this.ballBundle.mesh.rotation.x += (this.ballVel.z * 0.035);
    }
    const hScale = Math.max(0.45, 1 - (this.ballPos.y - BALL_RADIUS) * 0.12);
    this.ballBundle.shadow.scale.setScalar(hScale);
  }

  private updateCamera(dt: number, elapsed: number) {
    if (this.mode.kind === 'intro') {
      const ang = elapsed * 0.18;
      _camTargetPos.set(Math.cos(ang) * 34, 15 + Math.sin(elapsed * 0.4) * 2.5, Math.sin(ang) * 28);
      _camLookTarget.set(0, 1.2, 0);
    } else if (this.mode.kind === 'result') {
      _camTargetPos.set(Math.sin(elapsed * 0.45) * 4.2, 2.3, 4.8);
      _camLookTarget.set(0, 1.45, 0);
    } else if (this.closeUpTimer > 0 && this.activeActor) {
      _camTargetPos.set(this.ballPos.x - 5.5, 2.4, this.ballPos.z + 4.5);
      _camLookTarget.set(this.ballPos.x, 0.9, this.ballPos.z);
    } else if (this.cameraPreset === 'tactical') {
      _camTargetPos.set(this.ballPos.x * 0.55, 34, this.ballPos.z * 0.45 + 24);
      _camLookTarget.set(this.ballPos.x * 0.65, 0.5, this.ballPos.z * 0.5);
    } else if (this.cameraPreset === 'action' && this.activeActor) {
      _camTargetPos.set(this.activeActor.pos.x - 10, 5.2, this.activeActor.pos.z + 9);
      _camLookTarget.set(this.activeActor.pos.x + 5, 0.9, this.activeActor.pos.z);
    } else if (this.cameraPreset === 'closeup' && this.activeActor) {
      _camTargetPos.set(this.activeActor.pos.x - 4.5, 2.5, this.activeActor.pos.z + 5.2);
      _camLookTarget.set(this.activeActor.pos.x + 2, 1.1, this.activeActor.pos.z);
    } else {
      // Broadcast PS3 PES-style wide angled stadium camera
      const bx = this.mode.kind === 'stem' ? 28 : this.ballPos.x;
      const bz = this.mode.kind === 'stem' ? 0 : this.ballPos.z;
      _camTargetPos.set(bx * 0.68 - 4, 16.5, bz * 0.55 + 24);
      _camLookTarget.set(bx * 0.85, 0.7, bz * 0.65);
    }

    const dampFactor = 5.2;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTargetPos.x, dampFactor, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camTargetPos.y, dampFactor, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camTargetPos.z, dampFactor, dt);
    this.camera.lookAt(_camLookTarget);
  }

  private animateCrowd(elapsed: number) {
    const crowd = this.stadium.crowdMesh;
    const base = this.stadium.crowdBasePositions;
    const amp = this.crowdExciteTimer > 0 ? 0.35 : 0.08;
    const freq = this.crowdExciteTimer > 0 ? 9.0 : 2.8;
    for (let i = 0; i < crowd.count; i++) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      const bz = base[i * 3 + 2];
      const bounce = Math.abs(Math.sin(elapsed * freq + i * 0.6)) * amp;
      _dummyObj.position.set(bx, by + bounce, bz);
      _dummyObj.scale.setScalar(1);
      _dummyObj.updateMatrix();
      crowd.setMatrixAt(i, _dummyObj.matrix);
    }
    crowd.instanceMatrix.needsUpdate = true;
  }

  private emitHudTelemetry() {
    const ballSpeed = this.ballVel.length();
    const playerSpeed = this.activeActor ? this.activeActor.vel.length() : 0;
    const speedMs = Math.max(playerSpeed, ballSpeed);
    const kineticEnergyJ = Math.round(0.5 * BALL_MASS * ballSpeed * ballSpeed);
    const momentumKgMs = Number((BALL_MASS * ballSpeed).toFixed(1));
    const facingDeg = this.activeActor
      ? Math.round(((THREE.MathUtils.radToDeg(this.activeActor.facing) % 360) + 360) % 360)
      : 0;
    const distToTarget = this.targets.length > 0
      ? Math.round(this.ballPos.distanceTo(this.targets[0].pos))
      : Math.round(Math.hypot(44 - this.ballPos.x, this.ballPos.z));

    const matchClockMin =
      this.mode.kind === 'match'
        ? Math.min(90, Math.round((this.elapsedModeTime / 150) * 90))
        : undefined;

    const headingOpts =
      (this.mode.kind === 'training' &&
        this.mode.technique === 'heading' &&
        this.headingPhase === 'decision') ||
      (this.mode.kind === 'skill_challenge' && this.skillStage === 3)
        ? [
            {
              label: 'Sundul dengan DAHI, leher terkunci & mata terbuka ke target',
              isSafeOptimal: true,
              reason: 'Tulang dahi kuat dan penguncian leher mencegah cedera serta akurat!',
            },
            {
              label: 'Sundul dengan ubun-ubun (atas kepala) sambil memejamkan mata',
              isSafeOptimal: false,
              reason: 'Ubun-ubun rentan cedera dan kehilangan kontrol arah bola!',
            },
            {
              label: 'Tahan bola dengan dada lalu kontrol di rumput saat ruang aman',
              isSafeOptimal: true,
              reason: 'Kontrol dada adalah alternatif sangat aman ketika tidak harus menyundul!',
            },
          ]
        : undefined;

    const tacticalPrompt = this.activeTacticalPromptId
      ? TACTICAL_PROMPTS.find((p) => p.id === this.activeTacticalPromptId) || null
      : null;

    this.callbacks.onTelemetry({
      modeLabel:
        this.mode.kind === 'training'
          ? `LATIHAN ${this.mode.technique.toUpperCase()} · LV ${this.mode.level}`
          : this.mode.kind === 'match'
          ? `MATCH ${this.mode.config.format}`
          : this.mode.kind === 'skill_challenge'
          ? `SKILL CHALLENGE (${this.mode.difficulty})`
          : this.mode.kind.toUpperCase(),
      score: this.score,
      timeLeft: Math.ceil(this.modeTimeLeft),
      matchClockMin,
      homeGoals: this.homeGoals,
      awayGoals: this.awayGoals,
      speedMs: Number(speedMs.toFixed(1)),
      ballControlPct: this.ballOwner ? 96 : Math.max(40, Math.round(100 - this.ballPos.distanceTo(this.activeActor?.pos || this.ballPos) * 5)),
      passAngleDeg: facingDeg,
      passDistanceM: distToTarget,
      shotPowerPct: Math.round(this.input.shotPower * 100),
      kineticEnergyJ,
      momentumKgMs,
      accuracyPct: this.attempts > 0 ? Math.min(100, Math.round((this.successes / this.attempts) * 100)) : 100,
      obstaclesCleared: this.obstaclesCleared,
      obstaclesTotal: this.obstaclesTotal,
      stageIndex: this.mode.kind === 'skill_challenge' ? this.skillStage : undefined,
      stageLabel:
        this.mode.kind === 'skill_challenge'
          ? ['Passing', 'Dribbling', 'Heading', 'Shooting'][this.skillStage - 1]
          : undefined,
      feedbackText: this.feedbackText,
      feedbackTone: this.feedbackTone,
      commentaryText: this.commentaryText,
      staminaPct: Math.round(this.stamina),
      activePlayerName: this.activeActor?.name || 'Esperino #10',
      headingDecisionOptions: headingOpts,
      tacticalPrompt,
    });
  }

  public updateMatchJersey(jerseyColor: string) {
    this.actors
      .filter((a) => a.team === 'home' && a.role !== 'gk')
      .forEach((a, idx) => updatePlayerAppearance(a.model, jerseyColor, '#0f172a', String(idx + 7)));
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('resize', this.handleResize);

    this.scene.traverse((obj) => {
      const renderable = obj as THREE.Mesh | THREE.Line;
      if (renderable.geometry) {
        renderable.geometry.dispose();
      }
      if (renderable.material) {
        if (Array.isArray(renderable.material)) renderable.material.forEach((mat) => mat.dispose());
        else renderable.material.dispose();
      }
    });
    this.renderer.dispose();
  }
}
