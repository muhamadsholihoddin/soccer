import * as THREE from 'three';
import {
  createAdBoardTexture,
  createBallTexture,
  createContactShadowTexture,
  createJerseyNumberTexture,
  createNetTexture,
  createPitchTexture,
} from './textures';

export interface ArticulatedPlayer {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  ring: THREE.Mesh;
  jerseyMat: THREE.MeshStandardMaterial;
  shortsMat: THREE.MeshStandardMaterial;
  actionTimer: number;
  actionType: 'idle' | 'pass' | 'shoot' | 'head' | 'celebrate';
  runPhase: number;
}

export interface PlayerVisualOptions {
  jerseyColor: string;
  shortsColor: string;
  skinColor?: string;
  hairColor?: string;
  numberText?: string;
  isGoalkeeper?: boolean;
  shadowTexture?: THREE.Texture;
}

export function createPlayerModel(opts: PlayerVisualOptions): ArticulatedPlayer {
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({
    color: opts.skinColor || '#d69e72',
    roughness: 0.72,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: opts.hairColor || '#1e1b18',
    roughness: 0.85,
    metalness: 0.05,
  });

  const jerseyTex = createJerseyNumberTexture(
    opts.jerseyColor,
    opts.shortsColor,
    opts.numberText || '10'
  );
  const jerseyMat = new THREE.MeshStandardMaterial({
    map: jerseyTex,
    roughness: 0.65,
    metalness: 0.05,
  });

  const shortsMat = new THREE.MeshStandardMaterial({
    color: opts.shortsColor,
    roughness: 0.68,
    metalness: 0.04,
  });

  const sockMat = new THREE.MeshStandardMaterial({
    color: opts.jerseyColor,
    roughness: 0.75,
    metalness: 0.02,
  });

  const bootMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.32,
    metalness: 0.25,
  });

  const bootAccentMat = new THREE.MeshStandardMaterial({
    color: opts.isGoalkeeper ? '#facc15' : '#38bdf8',
    roughness: 0.28,
    metalness: 0.35,
  });

  // Contact shadow & active player selection ring (grounded at y = 0.02)
  if (opts.shadowTexture) {
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 1.15),
      new THREE.MeshBasicMaterial({
        map: opts.shadowTexture,
        transparent: true,
        depthWrite: false,
        opacity: 0.55,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.02;
    root.add(shadowPlane);
  }

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.7, 32),
    new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  ring.visible = false;
  root.add(ring);

  // Hips / Pelvis pivot at ~0.92m
  const hips = new THREE.Group();
  hips.position.y = 0.92;
  root.add(hips);

  const pelvisMesh = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.22), shortsMat);
  pelvisMesh.castShadow = true;
  hips.add(pelvisMesh);

  // Torso (Primary silhouette)
  const torso = new THREE.Group();
  torso.position.y = 0.08;
  hips.add(torso);

  const chestMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.5, 12), jerseyMat);
  chestMesh.scale.set(1.05, 1, 0.68);
  chestMesh.position.y = 0.25;
  chestMesh.castShadow = true;
  torso.add(chestMesh);

  // Collar trim
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.022, 8, 16),
    shortsMat
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.51;
  torso.add(collar);

  // Head & Neck
  const head = new THREE.Group();
  head.position.y = 0.52;
  torso.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 10), skinMat);
  neck.position.y = 0.04;
  head.add(neck);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 14), skinMat);
  cranium.position.y = 0.19;
  cranium.scale.set(0.95, 1.06, 1.0);
  cranium.castShadow = true;
  head.add(cranium);

  // Hair cap (exposes forehead for heading instruction)
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hair.position.set(0, 0.205, -0.015);
  hair.rotation.x = -0.25;
  hair.castShadow = true;
  head.add(hair);

  // Subtle brow/eyes indicator so facing direction is always clear
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.4 });
  [-0.048, 0.048].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), eyeMat);
    eye.position.set(ex, 0.195, 0.132);
    head.add(eye);
  });

  // Arms (left & right)
  const createArm = (side: -1 | 1) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.26, 0.44, 0);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.18, 10), jerseyMat);
    sleeve.position.y = -0.08;
    sleeve.castShadow = true;
    armGroup.add(sleeve);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.042, 0.34, 10), skinMat);
    forearm.position.y = -0.32;
    forearm.castShadow = true;
    armGroup.add(forearm);

    const handMat = opts.isGoalkeeper
      ? new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.45 })
      : skinMat;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), handMat);
    hand.position.y = -0.5;
    armGroup.add(hand);

    return armGroup;
  };

  const leftArm = createArm(-1);
  const rightArm = createArm(1);
  torso.add(leftArm, rightArm);

  // Legs (thigh + knee-pivoted shin + sock + football boot with cleats)
  const createLeg = (side: -1 | 1) => {
    const hipGroup = new THREE.Group();
    hipGroup.position.set(side * 0.115, -0.04, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.075, 0.38, 10), shortsMat);
    thigh.position.y = -0.19;
    thigh.castShadow = true;
    hipGroup.add(thigh);

    const shinGroup = new THREE.Group();
    shinGroup.position.y = -0.39;
    hipGroup.add(shinGroup);

    const kneeSkin = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.09, 10), skinMat);
    kneeSkin.position.y = -0.04;
    shinGroup.add(kneeSkin);

    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.05, 0.32, 10), sockMat);
    sock.position.y = -0.23;
    sock.castShadow = true;
    shinGroup.add(sock);

    // Boot + toe stripe
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.085, 0.24), bootMat);
    boot.position.set(0, -0.43, 0.045);
    boot.castShadow = true;
    shinGroup.add(boot);

    const bootStripe = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.025, 0.14), bootAccentMat);
    bootStripe.position.set(0, -0.42, 0.06);
    shinGroup.add(bootStripe);

    return { hipGroup, shinGroup };
  };

  const left = createLeg(-1);
  const right = createLeg(1);
  hips.add(left.hipGroup, right.hipGroup);

  return {
    root,
    hips,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg: left.hipGroup,
    rightLeg: right.hipGroup,
    leftShin: left.shinGroup,
    rightShin: right.shinGroup,
    ring,
    jerseyMat,
    shortsMat,
    actionTimer: 0,
    actionType: 'idle',
    runPhase: Math.random() * Math.PI * 2,
  };
}

export function updatePlayerAppearance(
  player: ArticulatedPlayer,
  jerseyColor: string,
  shortsColor: string,
  numberText = '10'
) {
  const newTex = createJerseyNumberTexture(jerseyColor, shortsColor, numberText);
  if (player.jerseyMat.map) player.jerseyMat.map.dispose();
  player.jerseyMat.map = newTex;
  player.jerseyMat.needsUpdate = true;
  player.shortsMat.color.set(shortsColor);
}

export function animatePlayerPose(
  player: ArticulatedPlayer,
  speedRatio: number,
  dt: number,
  elapsed: number
) {
  if (player.actionTimer > 0) {
    player.actionTimer = Math.max(0, player.actionTimer - dt);
  } else if (player.actionType !== 'celebrate') {
    player.actionType = 'idle';
  }

  // Trophy celebration pose
  if (player.actionType === 'celebrate') {
    const wave = Math.sin(elapsed * 4.5) * 0.12;
    player.hips.position.y = 0.92 + Math.abs(Math.sin(elapsed * 3.2)) * 0.16;
    player.torso.rotation.x = -0.06;
    player.leftArm.rotation.x = -Math.PI * 0.85 + wave;
    player.rightArm.rotation.x = -Math.PI * 0.85 - wave;
    player.leftArm.rotation.z = -0.25;
    player.rightArm.rotation.z = 0.25;
    player.leftLeg.rotation.x = 0.08;
    player.rightLeg.rotation.x = -0.08;
    player.leftShin.rotation.x = 0.12;
    player.rightShin.rotation.x = 0.12;
    return;
  }

  // Kick / Pass / Header action overrides
  if (player.actionTimer > 0) {
    const p = 1 - player.actionTimer / 0.42;
    if (player.actionType === 'shoot' || player.actionType === 'pass') {
      const swing = Math.sin(p * Math.PI);
      const powerScale = player.actionType === 'shoot' ? 1.25 : 0.85;
      player.rightLeg.rotation.x = -swing * 1.15 * powerScale;
      player.rightShin.rotation.x = Math.max(0, (0.5 - p) * 1.3);
      player.leftLeg.rotation.x = 0.22 * swing;
      player.leftShin.rotation.x = 0.25;
      player.torso.rotation.x = player.actionType === 'shoot' ? 0.22 * swing : 0.12 * swing;
      player.leftArm.rotation.x = 0.7 * swing;
      player.rightArm.rotation.x = -0.6 * swing;
      player.hips.position.y = 0.92 - 0.05 * swing;
      return;
    }
    if (player.actionType === 'head') {
      const jump = Math.sin(p * Math.PI);
      player.hips.position.y = 0.92 + jump * 0.65;
      player.torso.rotation.x = (p < 0.45 ? -0.32 : 0.35) * jump;
      player.head.rotation.x = p < 0.45 ? -0.15 : 0.28;
      player.leftArm.rotation.z = -0.75 * jump;
      player.rightArm.rotation.z = 0.75 * jump;
      player.leftShin.rotation.x = 0.45 * jump;
      player.rightShin.rotation.x = 0.45 * jump;
      return;
    }
  }

  // Normal locomotion (idle breathing -> jog -> sprint)
  if (speedRatio > 0.06) {
    const freq = 6.5 + speedRatio * 7.5;
    player.runPhase += dt * freq;
    const amp = 0.25 + speedRatio * 0.65;

    player.leftLeg.rotation.x = Math.sin(player.runPhase) * amp;
    player.rightLeg.rotation.x = -Math.sin(player.runPhase) * amp;
    player.leftShin.rotation.x = Math.max(0.05, Math.cos(player.runPhase) * amp * 0.95);
    player.rightShin.rotation.x = Math.max(0.05, -Math.cos(player.runPhase) * amp * 0.95);

    player.leftArm.rotation.x = -Math.sin(player.runPhase) * amp * 0.85;
    player.rightArm.rotation.x = Math.sin(player.runPhase) * amp * 0.85;
    player.leftArm.rotation.z = -0.12;
    player.rightArm.rotation.z = 0.12;

    player.torso.rotation.x = 0.08 + speedRatio * 0.18;
    player.head.rotation.x = -0.05;
    player.hips.position.y = 0.92 + Math.abs(Math.sin(player.runPhase)) * 0.065 * speedRatio;
  } else {
    const idleBreathe = Math.sin(elapsed * 2.4 + player.runPhase) * 0.03;
    player.leftLeg.rotation.x = THREE.MathUtils.lerp(player.leftLeg.rotation.x, 0, 0.18);
    player.rightLeg.rotation.x = THREE.MathUtils.lerp(player.rightLeg.rotation.x, 0, 0.18);
    player.leftShin.rotation.x = THREE.MathUtils.lerp(player.leftShin.rotation.x, 0.04, 0.18);
    player.rightShin.rotation.x = THREE.MathUtils.lerp(player.rightShin.rotation.x, 0.04, 0.18);
    player.leftArm.rotation.x = idleBreathe;
    player.rightArm.rotation.x = -idleBreathe;
    player.leftArm.rotation.z = -0.1;
    player.rightArm.rotation.z = 0.1;
    player.torso.rotation.x = 0.03 + idleBreathe * 0.5;
    player.head.rotation.x = 0;
    player.hips.position.y = 0.92 + idleBreathe * 0.25;
  }
}

export function createBallModel(maxAnisotropy = 4): {
  group: THREE.Group;
  mesh: THREE.Mesh;
  shadow: THREE.Mesh;
} {
  const group = new THREE.Group();
  const radius = 0.22;
  const ballTex = createBallTexture(maxAnisotropy);
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 24, 24),
    new THREE.MeshStandardMaterial({
      map: ballTex,
      roughness: 0.36,
      metalness: 0.05,
    })
  );
  mesh.position.y = radius;
  mesh.castShadow = true;
  group.add(mesh);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.65, 0.65),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.6,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  group.add(shadow);

  return { group, mesh, shadow };
}

export function createGoalModel(): THREE.Group {
  const goal = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.25,
    metalness: 0.72,
  });

  // FIFA standard width 7.32m, height 2.44m, depth 2.1m
  const halfW = 3.66;
  const height = 2.44;
  const depth = 2.1;
  const postR = 0.075;

  const leftPost = new THREE.Mesh(new THREE.CylinderGeometry(postR, postR, height, 12), postMat);
  leftPost.position.set(0, height / 2, -halfW);
  leftPost.castShadow = true;

  const rightPost = new THREE.Mesh(new THREE.CylinderGeometry(postR, postR, height, 12), postMat);
  rightPost.position.set(0, height / 2, halfW);
  rightPost.castShadow = true;

  const crossbar = new THREE.Mesh(
    new THREE.CylinderGeometry(postR, postR, halfW * 2 + postR * 2, 12),
    postMat
  );
  crossbar.rotation.x = Math.PI / 2;
  crossbar.position.set(0, height, 0);
  crossbar.castShadow = true;

  // Back frame stanchions
  [-halfW, halfW].forEach((zPos) => {
    const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, depth, 8), postMat);
    topBar.rotation.z = Math.PI / 2;
    topBar.position.set(depth / 2, height, zPos);
    goal.add(topBar);

    const backPost = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, height, 8), postMat);
    backPost.position.set(depth, height / 2, zPos);
    goal.add(backPost);

    const baseBar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, depth, 8), postMat);
    baseBar.rotation.z = Math.PI / 2;
    baseBar.position.set(depth / 2, 0.045, zPos);
    goal.add(baseBar);
  });

  const backBase = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, halfW * 2, 8), postMat);
  backBase.rotation.x = Math.PI / 2;
  backBase.position.set(depth, 0.045, 0);

  // Netting panels
  const netMat = new THREE.MeshStandardMaterial({
    map: createNetTexture(),
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    roughness: 0.9,
    depthWrite: false,
  });

  const backNet = new THREE.Mesh(new THREE.PlaneGeometry(halfW * 2, height), netMat);
  backNet.rotation.y = Math.PI / 2;
  backNet.position.set(depth, height / 2, 0);

  const roofNet = new THREE.Mesh(new THREE.PlaneGeometry(depth, halfW * 2), netMat);
  roofNet.rotation.x = Math.PI / 2;
  roofNet.position.set(depth / 2, height, 0);

  const sideNetL = new THREE.Mesh(new THREE.PlaneGeometry(depth, height), netMat);
  sideNetL.position.set(depth / 2, height / 2, -halfW);

  const sideNetR = new THREE.Mesh(new THREE.PlaneGeometry(depth, height), netMat);
  sideNetR.position.set(depth / 2, height / 2, halfW);

  goal.add(leftPost, rightPost, crossbar, backBase, backNet, roofNet, sideNetL, sideNetR);
  return goal;
}

export function createConeModel(): THREE.Group {
  const cone = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.65 });
  const orangeMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.4 });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.35,
    emissive: '#ffffff',
    emissiveIntensity: 0.12,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.46), baseMat);
  base.position.y = 0.025;
  base.castShadow = true;

  const body = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.56, 14), orangeMat);
  body.position.y = 0.3;
  body.castShadow = true;

  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.115, 0.11, 14), stripeMat);
  stripe.position.y = 0.33;

  cone.add(base, body, stripe);
  return cone;
}

export function createTrophyModel(): THREE.Group {
  const trophy = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    roughness: 0.18,
    metalness: 0.92,
  });
  const baseMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.25,
    metalness: 0.35,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.14, 16), baseMat);
  base.position.y = 0.07;

  const points = [
    new THREE.Vector2(0.01, 0.14),
    new THREE.Vector2(0.12, 0.16),
    new THREE.Vector2(0.055, 0.28),
    new THREE.Vector2(0.07, 0.42),
    new THREE.Vector2(0.22, 0.56),
    new THREE.Vector2(0.25, 0.74),
    new THREE.Vector2(0.2, 0.74),
    new THREE.Vector2(0.16, 0.56),
    new THREE.Vector2(0.01, 0.46),
  ];
  const cup = new THREE.Mesh(new THREE.LatheGeometry(points, 24), goldMat);
  cup.castShadow = true;

  // Handles
  [-1, 1].forEach((side) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.22, 0.68, 0),
      new THREE.Vector3(side * 0.34, 0.64, 0),
      new THREE.Vector3(side * 0.29, 0.5, 0),
      new THREE.Vector3(side * 0.14, 0.46, 0),
    ]);
    const handle = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.022, 8, false), goldMat);
    trophy.add(handle);
  });

  trophy.add(base, cup);
  return trophy;
}

export interface StadiumBundle {
  group: THREE.Group;
  crowdMesh: THREE.InstancedMesh;
  crowdBasePositions: Float32Array;
  floodlightMats: THREE.MeshStandardMaterial[];
  skyMat: THREE.MeshBasicMaterial;
}

export function createStadiumEnvironment(maxAnisotropy = 4): StadiumBundle {
  const group = new THREE.Group();

  // Extended stadium outer ground apron (prevents floating island void)
  const apron = new THREE.Mesh(
    new THREE.PlaneGeometry(340, 340),
    new THREE.MeshStandardMaterial({ color: '#0b1322', roughness: 0.92, metalness: 0.05 })
  );
  apron.rotation.x = -Math.PI / 2;
  apron.position.y = -0.04;
  apron.receiveShadow = true;
  group.add(apron);

  // Athletic track surround around pitch
  const trackMat = new THREE.MeshStandardMaterial({ color: '#14332a', roughness: 0.85 });
  const track = new THREE.Mesh(new THREE.PlaneGeometry(114, 78), trackMat);
  track.rotation.x = -Math.PI / 2;
  track.position.y = -0.01;
  track.receiveShadow = true;
  group.add(track);

  // Playable FIFA-proportioned Pitch (96m x 62m)
  const pitchTex = createPitchTexture(maxAnisotropy);
  const pitch = new THREE.Mesh(
    new THREE.PlaneGeometry(96, 62),
    new THREE.MeshStandardMaterial({
      map: pitchTex,
      roughness: 0.84,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.y = 0.0;
  pitch.receiveShadow = true;
  group.add(pitch);

  // Two goals at X = -44 and X = +44
  const goalLeft = createGoalModel();
  goalLeft.position.set(-44, 0, 0);
  goalLeft.rotation.y = Math.PI;
  group.add(goalLeft);

  const goalRight = createGoalModel();
  goalRight.position.set(44, 0, 0);
  group.add(goalRight);

  // LED Ad-boards perimeter
  const adTex = createAdBoardTexture(maxAnisotropy);
  const adMat = new THREE.MeshStandardMaterial({
    map: adTex,
    roughness: 0.35,
    emissive: '#0c4a6e',
    emissiveIntensity: 0.35,
  });

  const northBoard = new THREE.Mesh(new THREE.BoxGeometry(92, 1.15, 0.35), adMat);
  northBoard.position.set(0, 0.58, -33.5);
  const southBoard = new THREE.Mesh(new THREE.BoxGeometry(92, 1.15, 0.35), adMat);
  southBoard.position.set(0, 0.58, 33.5);
  const westBoard = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.15, 62), adMat);
  westBoard.position.set(-48.5, 0.58, 0);
  const eastBoard = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.15, 62), adMat);
  eastBoard.position.set(48.5, 0.58, 0);
  group.add(northBoard, southBoard, westBoard, eastBoard);

  // Multi-tier Stadium Grandstands (concrete structure + tiered seating + roof canopy)
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 });
  const tierBlueMat = new THREE.MeshStandardMaterial({ color: '#0f3460', roughness: 0.72 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.45, metalness: 0.55 });

  const buildStandSide = (length: number, posX: number, posZ: number, rotY: number) => {
    const stand = new THREE.Group();
    stand.position.set(posX, 0, posZ);
    stand.rotation.y = rotY;

    // Wall base
    const wall = new THREE.Mesh(new THREE.BoxGeometry(length, 2.5, 1.2), concreteMat);
    wall.position.set(0, 1.25, 0);
    stand.add(wall);

    // 4 stepped seating tiers
    for (let t = 0; t < 4; t++) {
      const tier = new THREE.Mesh(new THREE.BoxGeometry(length, 2.2, 4.2), tierBlueMat);
      tier.position.set(0, 2.2 + t * 2.2, 2.5 + t * 3.8);
      tier.receiveShadow = true;
      stand.add(tier);
    }

    // Stadium roof overhang
    const roof = new THREE.Mesh(new THREE.BoxGeometry(length + 4, 0.7, 16), roofMat);
    roof.position.set(0, 14.5, 11);
    roof.rotation.x = 0.14;
    stand.add(roof);

    // Steel support pillars
    for (let p = -length / 2 + 8; p <= length / 2 - 8; p += 18) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 14, 8), roofMat);
      pillar.position.set(p, 7.2, 17);
      stand.add(pillar);
    }

    group.add(stand);
  };

  buildStandSide(98, 0, -37.5, Math.PI); // North Stand
  buildStandSide(98, 0, 37.5, 0);        // South Stand
  buildStandSide(66, -52.5, 0, -Math.PI / 2); // West Stand
  buildStandSide(66, 52.5, 0, Math.PI / 2);   // East Stand

  // 4 Iconic Stadium Floodlight Pylons
  const floodlightMats: THREE.MeshStandardMaterial[] = [];
  const pylonMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.45, metalness: 0.7 });
  const pylonCoords: [number, number][] = [
    [-55, -40],
    [55, -40],
    [-55, 40],
    [55, 40],
  ];

  pylonCoords.forEach(([px, pz]) => {
    const tower = new THREE.Group();
    tower.position.set(px, 0, pz);
    tower.lookAt(0, 8, 0);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.95, 29, 10), pylonMat);
    mast.position.y = 14.5;
    tower.add(mast);

    const headPanel = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.6, 0.7), pylonMat);
    headPanel.position.set(0, 29, 0.6);
    headPanel.rotation.x = 0.35;
    tower.add(headPanel);

    const bulbMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#fef08a',
      emissiveIntensity: 2.2,
      roughness: 0.1,
    });
    floodlightMats.push(bulbMat);

    const lightBank = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 3.0), bulbMat);
    lightBank.position.set(0, 29, 1.0);
    lightBank.rotation.x = 0.35;
    tower.add(lightBank);

    group.add(tower);
  });

  // Animated InstancedMesh Crowd Spectators (480 spectators across the stands)
  const crowdGeo = new THREE.CapsuleGeometry(0.24, 0.42, 4, 8);
  const crowdMat = new THREE.MeshStandardMaterial({ roughness: 0.78, metalness: 0.05 });
  const crowdCount = 480;
  const crowdMesh = new THREE.InstancedMesh(crowdGeo, crowdMat, crowdCount);
  const crowdBasePositions = new Float32Array(crowdCount * 3);
  const dummy = new THREE.Object3D();
  const shirtPalette = [
    new THREE.Color('#0ea5e9'),
    new THREE.Color('#10b981'),
    new THREE.Color('#f8fafc'),
    new THREE.Color('#ef4444'),
    new THREE.Color('#eab308'),
  ];

  let idx = 0;
  // North & South stands spectators
  for (let side = 0; side < 2; side++) {
    const zSign = side === 0 ? -1 : 1;
    for (let tier = 0; tier < 4; tier++) {
      for (let s = 0; s < 40; s++) {
        if (idx >= crowdCount) break;
        const x = -43 + s * 2.2 + (Math.random() - 0.5) * 0.6;
        const y = 3.6 + tier * 2.2;
        const z = zSign * (40.2 + tier * 3.8);
        crowdBasePositions[idx * 3] = x;
        crowdBasePositions[idx * 3 + 1] = y;
        crowdBasePositions[idx * 3 + 2] = z;
        dummy.position.set(x, y, z);
        dummy.scale.setScalar(0.9 + Math.random() * 0.25);
        dummy.updateMatrix();
        crowdMesh.setMatrixAt(idx, dummy.matrix);
        crowdMesh.setColorAt(idx, shirtPalette[(idx + tier) % shirtPalette.length]);
        idx++;
      }
    }
  }
  // East & West stands spectators
  for (let side = 0; side < 2; side++) {
    const xSign = side === 0 ? -1 : 1;
    for (let tier = 0; tier < 4; tier++) {
      for (let s = 0; s < 20; s++) {
        if (idx >= crowdCount) break;
        const z = -26 + s * 2.7 + (Math.random() - 0.5) * 0.5;
        const y = 3.6 + tier * 2.2;
        const x = xSign * (55.2 + tier * 3.8);
        crowdBasePositions[idx * 3] = x;
        crowdBasePositions[idx * 3 + 1] = y;
        crowdBasePositions[idx * 3 + 2] = z;
        dummy.position.set(x, y, z);
        dummy.scale.setScalar(0.9 + Math.random() * 0.25);
        dummy.updateMatrix();
        crowdMesh.setMatrixAt(idx, dummy.matrix);
        crowdMesh.setColorAt(idx, shirtPalette[(idx + side) % shirtPalette.length]);
        idx++;
      }
    }
  }
  crowdMesh.count = idx;
  crowdMesh.instanceMatrix.needsUpdate = true;
  if (crowdMesh.instanceColor) crowdMesh.instanceColor.needsUpdate = true;
  crowdMesh.computeBoundingSphere();
  crowdMesh.frustumCulled = false;
  group.add(crowdMesh);

  // Subtle sky dome for atmospheric backdrop
  const skyMat = new THREE.MeshBasicMaterial({
    color: '#060c1a',
    side: THREE.BackSide,
    fog: false,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(210, 24, 16), skyMat);
  group.add(skyDome);

  return { group, crowdMesh, crowdBasePositions, floodlightMats, skyMat };
}
