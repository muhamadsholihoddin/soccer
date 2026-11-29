import {
  BadgeId,
  BadgeInfo,
  DailyChallengeSpec,
  QuizQuestion,
  StemLearningTopic,
  TacticalDecisionPrompt,
  TeamPreset,
  TechniqueId,
  TrainingMissionSpec,
} from '../types/game';

export const DAILY_CHALLENGE_POOL: DailyChallengeSpec[] = [
  {
    id: 'dc_playmaker',
    title: 'Playmaker & Finisher Harian',
    subtitle: 'Kombinasikan akurasi passing dan penyelesaian gol di Training atau Match.',
    bonusXp: 350,
    tasks: [
      {
        metric: 'passes',
        label: 'Passing Akurat',
        target: 10,
        recommendedScreen: 'training',
        recommendedTechnique: 'passing',
      },
      {
        metric: 'goals',
        label: 'Gol ke Gawang',
        target: 3,
        recommendedScreen: 'training',
        recommendedTechnique: 'shooting',
      },
    ],
  },
  {
    id: 'dc_agility_aerial',
    title: 'Kelincahan & Duel Udara Aman',
    subtitle: 'Latih kontrol dribbling melewati rintangan serta teknik heading dahi yang aman.',
    bonusXp: 350,
    tasks: [
      {
        metric: 'dribbles',
        label: 'Gerbang Dribbling',
        target: 10,
        recommendedScreen: 'training',
        recommendedTechnique: 'dribbling',
      },
      {
        metric: 'headers',
        label: 'Heading Aman & Tepat',
        target: 3,
        recommendedScreen: 'training',
        recommendedTechnique: 'heading',
      },
    ],
  },
  {
    id: 'dc_all_rounder',
    title: 'Tantangan All-Rounder STEM',
    subtitle: 'Padukan operan terukur, giringan bola cepat, dan tembakan berenergi kinetik tinggi.',
    bonusXp: 400,
    tasks: [
      {
        metric: 'passes',
        label: 'Passing Akurat',
        target: 6,
        recommendedScreen: 'training',
        recommendedTechnique: 'passing',
      },
      {
        metric: 'dribbles',
        label: 'Gerbang Dribbling',
        target: 8,
        recommendedScreen: 'training',
        recommendedTechnique: 'dribbling',
      },
      {
        metric: 'goals',
        label: 'Gol ke Gawang',
        target: 2,
        recommendedScreen: 'training',
        recommendedTechnique: 'shooting',
      },
    ],
  },
  {
    id: 'dc_striker_clinic',
    title: 'Klinik Striker Stadion Esperino',
    subtitle: 'Asah ketajaman serangan lewat kombinasi passing, heading, dan shooting.',
    bonusXp: 400,
    tasks: [
      {
        metric: 'passes',
        label: 'Passing Akurat',
        target: 8,
        recommendedScreen: 'training',
        recommendedTechnique: 'passing',
      },
      {
        metric: 'headers',
        label: 'Heading Aman & Tepat',
        target: 2,
        recommendedScreen: 'training',
        recommendedTechnique: 'heading',
      },
      {
        metric: 'goals',
        label: 'Gol ke Gawang',
        target: 3,
        recommendedScreen: 'training',
        recommendedTechnique: 'shooting',
      },
    ],
  },
];

export function getLocalDayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyChallengeForDate(date = new Date()): DailyChallengeSpec {
  const dayNumber = Math.floor(
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() / 86400000
  );
  const idx = Math.abs(dayNumber) % DAILY_CHALLENGE_POOL.length;
  return DAILY_CHALLENGE_POOL[idx];
}

export function getMsUntilNextReset(date = new Date()): number {
  const nextMidnight = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + 1,
    0,
    0,
    0,
    0
  );
  return Math.max(0, nextMidnight.getTime() - date.getTime());
}

export const BADGES: Record<BadgeId, BadgeInfo> = {
  passing_expert: {
    id: 'passing_expert',
    name: 'Passing Expert',
    description: 'Menguasai teknik passing akurat dan analisis sudut operan.',
    color: '#0EA5E9',
  },
  dribbling_master: {
    id: 'dribbling_master',
    name: 'Dribbling Master',
    description: 'Menguasai kontrol bola, kecepatan, dan jalur dribbling.',
    color: '#10B981',
  },
  heading_specialist: {
    id: 'heading_specialist',
    name: 'Heading Specialist',
    description: 'Memahami teknik heading dahi yang aman, presisi, dan taktis.',
    color: '#38BDF8',
  },
  shooting_champion: {
    id: 'shooting_champion',
    name: 'Shooting Champion',
    description: 'Mampu mengeksekusi tendangan akurat dengan energi kinetik optimal.',
    color: '#22C55E',
  },
  stem_football_master: {
    id: 'stem_football_master',
    name: 'STEM Football Master',
    description: 'Menyelesaikan 4 misi teknik dasar serta lulus Evaluasi Akhir STEM.',
    color: '#F59E0B',
  },
};

export const TEAM_PRESETS: TeamPreset[] = [
  {
    id: 'esperino',
    name: 'Esperino FC',
    shortName: 'ESP',
    primaryColor: '#0EA5E9',
    secondaryColor: '#0F172A',
    styleNote: 'Tim Akademi STEM · Penguasaan bola & umpan segitiga cepat.',
  },
  {
    id: 'garuda',
    name: 'Garuda Muda',
    shortName: 'GAR',
    primaryColor: '#DC2626',
    secondaryColor: '#FFFFFF',
    styleNote: 'Agresif menyerang lewat sayap dengan kecepatan sprint tinggi.',
  },
  {
    id: 'zamrud',
    name: 'Zamrud Nusantara',
    shortName: 'ZAM',
    primaryColor: '#16A34A',
    secondaryColor: '#F8FAFC',
    styleNote: 'Pertahanan disiplin dan serangan balik langsung ke kotak penalti.',
  },
  {
    id: 'bintang',
    name: 'Bintang Biru',
    shortName: 'BIN',
    primaryColor: '#1D4ED8',
    secondaryColor: '#E2E8F0',
    styleNote: 'Keseimbangan lini tengah dan akurasi tendangan jarak menengah.',
  },
];

export const TRAINING_MISSIONS: TrainingMissionSpec[] = [
  {
    id: 'passing',
    code: 'MISI 1',
    title: 'PASSING TRAINING',
    subtitle: 'Mengoper Bola Akurat dengan Kaki Dalam, Luar & Punggung Kaki',
    goal: 'Siswa mampu memahami dan mempraktikkan teknik passing menggunakan kaki bagian dalam, kaki bagian luar, dan punggung kaki secara tepat sasaran.',
    badgeId: 'passing_expert',
    materials: [
      {
        heading: 'Pengertian & Tujuan Passing',
        body: 'Passing adalah teknik mengoper atau memindahkan bola kepada rekan satu tim. Tujuannya menjaga penguasaan bola, membangun serangan, membuka ruang pertahanan lawan, dan menciptakan peluang gol.',
      },
      {
        heading: 'Jenis-Jenis Passing',
        body: '1) Kaki bagian dalam: paling akurat untuk jarak pendek-menengah. 2) Kaki bagian luar: mengecoh lawan dengan efek melengkung (curl). 3) Punggung kaki: menghasilkan laju cepat untuk jarak jauh atau umpan lambung.',
      },
      {
        heading: 'Posisi Kaki Tumpu & Sentuhan Bola',
        body: 'Letakkan kaki tumpu sejajar di samping bola (±10–15 cm) dengan lutut sedikit ditekuk. Putar pergelangan kaki penendang keluar (untuk kaki dalam), kunci engkel, dan pukul tepat di titik tengah bola.',
      },
      {
        heading: 'Sikap Badan & Arah Operan',
        body: 'Condongkan badan sedikit ke depan agar bola tidak melambung liar. Pandangan fokus pada target sebelum mengayun kaki dari belakang ke depan disertai gerak lanjutan (follow-through).',
      },
    ],
    levels: [
      {
        level: 1,
        title: 'Level 1: Passing Jarak Dekat',
        objective: 'Kirim 4 operan kaki bagian dalam yang akurat kepada rekan di jarak ±10 meter.',
        targetScore: 400,
        hint: 'Arahkan analog ke rekan terdekat lalu tekan X (Passing).',
      },
      {
        level: 2,
        title: 'Level 2: Passing Jarak Menengah',
        objective: 'Lakukan 4 operan terarah ke target berjarak ±18 meter dengan akurasi tinggi.',
        targetScore: 500,
        hint: 'Gunakan garis indikator arah dan tekan X atau Segitiga untuk laju lebih cepat.',
      },
      {
        level: 3,
        title: 'Level 3: Passing Melewati Rintangan',
        objective: 'Cari celah di antara cone & penghalang untuk mengirim 4 operan bersih tanpa membentur cone.',
        targetScore: 600,
        hint: 'Geser posisi terlebih dahulu dengan Analog Kiri agar sudut jalur operan terbuka.',
      },
      {
        level: 4,
        title: 'Level 4: Passing ke Rekan Bergerak',
        objective: 'Baca pergerakan rekan yang berlari menyamping dan lakukan 4 through-pass tepat di jalur larinya.',
        targetScore: 700,
        hint: 'Arahkan sedikit ke depan arah lari rekan, lalu tekan Segitiga (Through Pass).',
      },
    ],
    stem: {
      science:
        'Mempelajari gaya dorong (impuls F·Δt), hukum II Newton (a = F/m), keseimbangan kaki tumpu, dan hubungan sudut perkenaan kaki terhadap arah bola.',
      technology:
        'Memanfaatkan simulasi 3D, garis proyeksi arah real-time, dan perekaman akurasi sudut tendangan secara digital.',
      engineering:
        'Merancang jalur operan paling aman dan efisien untuk melewati rintangan cone maupun celah antar-pemain bertahan.',
      mathematics:
        'Mengukur jarak operan (meter), sudut arah bola (derajat), kecepatan bola (m/s), serta menghitung persentase keberhasilan passing.',
    },
  },
  {
    id: 'dribbling',
    code: 'MISI 2',
    title: 'DRIBBLING TRAINING',
    subtitle: 'Menggiring & Mengontrol Bola Melewati Rintangan',
    goal: 'Siswa mampu memahami dan mempraktikkan teknik dribbling dengan kaki bagian dalam, kaki bagian luar, dan punggung kaki sambil menjaga kontrol bola.',
    badgeId: 'dribbling_master',
    materials: [
      {
        heading: 'Pengertian & Tujuan Dribbling',
        body: 'Dribbling adalah teknik menggiring bola menggunakan kaki sambil berlari. Tujuannya mempertahankan penguasaan bola, melewati pemain bertahan, mempercepat serangan balik, dan mencari posisi operan atau tembakan.',
      },
      {
        heading: 'Teknik Menggiring Bola',
        body: 'Gunakan sentuhan lembut dan ritmis dengan punggung kaki (saat berlari cepat di ruang terbuka) atau kaki bagian dalam/luar (saat berbelok tajam melewati lawan).',
      },
      {
        heading: 'Posisi Tubuh & Kontrol Bola',
        body: 'Condongkan tubuh sedikit ke depan dengan lutut lentur agar pusat massa rendah dan stabil. Jaga jarak bola tetap dekat dalam jangkauan langkah kaki (≤ 1 meter) agar sulit direbut.',
      },
      {
        heading: 'Perubahan Arah & Koordinasi Mata-Kaki',
        body: 'Jangan menunduk terus-menerus ke bola; latih pandangan perifer untuk membaca posisi cone dan bek sembari merasakan sentuhan bola dengan telapak dan sisi kaki.',
      },
    ],
    levels: [
      {
        level: 1,
        title: 'Level 1: Dribbling Lurus',
        objective: 'Giring bola lurus melewati 5 gerbang lintasan dalam kontrol rapat menuju garis akhir.',
        targetScore: 400,
        hint: 'Dorong Analog Kiri ke depan dengan stabil; tahan R1 hanya saat ruang aman.',
      },
      {
        level: 2,
        title: 'Level 2: Dribbling Zig-Zag',
        objective: 'Lakukan perubahan arah kiri-kanan melewati 6 titik zig-zag tanpa kehilangan penguasaan bola.',
        targetScore: 500,
        hint: 'Kurangi sprint (lepas R1) sebelum berbelok agar radius belok lebih tajam.',
      },
      {
        level: 3,
        title: 'Level 3: Dribbling Melewati Cone',
        objective: 'Selesaikan slalom 7 cone rapat dengan skor kontrol bola di atas 75%.',
        targetScore: 600,
        hint: 'Gunakan gerakan halus Analog Kiri mengikuti jalur lengkung antar-cone.',
      },
      {
        level: 4,
        title: 'Level 4: Dribbling Melewati Pemain Bertahan',
        objective: 'Hadapi dan lewati pemain bertahan aktif yang bergerak menghadang menuju zona finis.',
        targetScore: 700,
        hint: 'Pancing bek ke satu sisi lalu ubah arah cepat dengan sprint (R1) ke ruang kosong.',
      },
    ],
    stem: {
      science:
        'Mempelajari gaya gesek rumput yang memperlambat bola, gaya dorong kaki, perubahan kecepatan, momentum p = m·v, serta inersia saat berbelok.',
      technology:
        'Menggunakan simulasi kontrol bola real-time, speedometer pemain 3D, dan indikator penguasaan bola digital.',
      engineering:
        'Merancang lintasan gerak paling efisien untuk meminimalkan jarak tempuh dan menghindari zona tekel bek.',
      mathematics:
        'Menghitung jarak lintasan (m), waktu tempuh (s), kelajuan rata-rata (v = s/t), dan jumlah rintangan yang berhasil dilewati.',
    },
  },
  {
    id: 'heading',
    code: 'MISI 3',
    title: 'HEADING TRAINING',
    subtitle: 'Menyundul Bola Menggunakan Dahi Secara Tepat & Aman',
    goal: 'Siswa mampu memahami teknik dasar heading menggunakan bagian dahi secara benar, terukur, dan mengutamakan keselamatan.',
    safetyNote:
      'Keselamatan Utama: Gunakan selalu bagian DAHI (tulang frontal yang kuat), bukan ubun-ubun atau wajah. Kunci otot leher, mata tetap terbuka mengikuti bola, dan hindari benturan berulang yang berlebihan.',
    badgeId: 'heading_specialist',
    materials: [
      {
        heading: 'Pengertian & Tujuan Heading',
        body: 'Heading adalah teknik mengarahkan atau memantulkan bola dengan kepala saat bola berada di udara. Tujuannya mencetak gol dari umpan silang, mengoper ke rekan, atau menyapu bola berbahaya di pertahanan.',
      },
      {
        heading: 'Bagian Kepala & Keselamatan',
        body: 'Bagian kepala yang benar dan aman adalah DAHI (di atas alis, di bawah garis rambut). Otot leher harus dikencangkan agar kepala stabil, mata tetap terbuka, dan mulut tertutup rapat.',
      },
      {
        heading: 'Posisi Badan & Koordinasi Mata',
        body: 'Tarik tubuh sedikit ke belakang sebelum kontak seperti busur panah, lalu dorong badan ke depan saat menyundul. Lompat dengan tolakan dua atau satu kaki seimbang sambil menjaga tangan sebagai penyeimbang.',
      },
      {
        heading: 'Arah Bola & Pengambilan Keputusan',
        body: 'Arah bola setelah heading mengikuti hukum pemantulan dan sudut dahi: arahkan dahi ke bawah untuk tembakan ke gawang, atau menyamping untuk operan ke rekan.',
      },
    ],
    levels: [
      {
        level: 1,
        title: 'Level 1: Mengenali Teknik Heading Aman',
        objective: 'Amati bola lambung dari pelatih dan tentukan bagian kepala serta sikap leher yang aman.',
        targetScore: 400,
        hint: 'Perhatikan sudut datang bola pada simulasi 3D lalu pilih teknik dahi yang aman.',
      },
      {
        level: 2,
        title: 'Level 2: Menentukan Posisi Tubuh',
        objective: 'Gerakkan pemain ke titik jatuh parabola bola dan siapkan kuda-kuda sebelum bola tiba.',
        targetScore: 500,
        hint: 'Masuk ke cincin target di rumput dengan Analog Kiri dan jaga jarak pandang ke bola.',
      },
      {
        level: 3,
        title: 'Level 3: Menentukan Arah Bola',
        objective: 'Arahkan sudut sundulan dari umpan lambung pelatih tepat ke zona target gawang/rekan.',
        targetScore: 600,
        hint: 'Arahkan analog ke zona target lalu tekan Kotak/X saat bola memasuki zona kontak.',
      },
      {
        level: 4,
        title: 'Level 4: Keputusan Heading di Situasi Game',
        objective: 'Pilih keputusan terbaik saat menerima bola lambung: menyundul terarah, mengontrol dada, atau menghindar aman.',
        targetScore: 700,
        hint: 'Utamakan keselamatan dan efektivitas taktis sesuai posisi lawan di sekitar kotak penalti.',
      },
    ],
    stem: {
      science:
        'Mempelajari gerak parabola bola di udara, momentum tumbukan, hukum pemantulan, dan biomekanika penguncian otot leher.',
      technology:
        'Menggunakan animasi 3D gerak lambat (slow-motion) dan simulasi prediksi lintasan pantulan bola.',
      engineering:
        'Menentukan posisi berdiri optimal dan strategi arah pantulan bola menuju ruang kosong atau target.',
      mathematics:
        'Memperkirakan sudut datang dan sudut pantul (θ), tinggi puncak parabola, serta jarak jatuh bola.',
    },
  },
  {
    id: 'shooting',
    code: 'MISI 4',
    title: 'SHOOTING TRAINING',
    subtitle: 'Menendang Bola ke Gawang dengan Akurasi & Tenaga Optimal',
    goal: 'Siswa mampu memahami dan mempraktikkan teknik shooting menggunakan kaki bagian dalam dan punggung kaki untuk mencetak gol.',
    badgeId: 'shooting_champion',
    materials: [
      {
        heading: 'Pengertian & Tujuan Shooting',
        body: 'Shooting adalah teknik menendang bola ke arah gawang dengan kekuatan dan akurasi untuk mencetak gol. Ini merupakan teknik penyelesaian akhir terpenting dalam sepak bola.',
      },
      {
        heading: 'Teknik Shooting (Kaki Dalam vs Punggung Kaki)',
        body: 'Kaki bagian dalam cocok untuk tendangan terarah (finesse/placing) ke sudut gawang. Punggung kaki (instep) menghasilkan tenaga maksimal untuk tembakan keras jarak menengah-jauh.',
      },
      {
        heading: 'Posisi Kaki Tumpu & Sikap Badan',
        body: 'Kaki tumpu diletakkan kokoh di samping bola mengarah ke target. Badan sedikit condong ke depan agar bola tidak melambung terlalu tinggi di atas mistar.',
      },
      {
        heading: 'Gerakan Lanjutan & Ketepatan',
        body: 'Setelah kaki menyentuh bagian tengah-bawah bola, lanjutkan ayunan kaki (follow-through) menuju target. Perhatikan posisi penjaga gawang untuk membidik ruang terjauh dari jangkauannya.',
      },
    ],
    levels: [
      {
        level: 1,
        title: 'Level 1: Shooting ke Tengah Gawang',
        objective: 'Cetak 3 gol ke sasaran gawang dengan kekuatan terkontrol (40–70%).',
        targetScore: 400,
        hint: 'Arahkan ke gawang dan tahan tombol Kotak (Shooting) lalu lepas pada bar hijau.',
      },
      {
        level: 2,
        title: 'Level 2: Shooting ke Sudut Kanan & Kiri',
        objective: 'Bidik target sudut kanan dan kiri gawang agar tidak terjangkau penjaga gawang.',
        targetScore: 550,
        hint: 'Geser arah bidikan ke pojok gawang dengan Analog Kiri sebelum melepas Kotak.',
      },
      {
        level: 3,
        title: 'Level 3: Shooting Melewati Pemain Bertahan',
        objective: 'Cari sudut tembak bebas di samping pemain bertahan untuk mencetak 3 gol.',
        targetScore: 650,
        hint: 'Gerakkan pemain ke kiri/kanan agar garis tembak tidak terhalang bek.',
      },
      {
        level: 4,
        title: 'Level 4: Shooting Situasi Pertandingan',
        objective: 'Terima umpan terobosan, kendalikan langkah, dan selesaikan peluang melawan kiper & bek aktif.',
        targetScore: 750,
        hint: 'Baca gerakan kiper lalu tembak ke sisi yang berlawanan dengan langkahnya.',
      },
    ],
    stem: {
      science:
        'Mempelajari gaya otot kaki, energi kinetik (Ek = ½mv²), momentum bola, serta pengaruh sudut elevasi pada lintasan parabola.',
      technology:
        'Menggunakan animasi 3D shooting, indikator kekuatan tendangan digital, dan kamera close-up gol.',
      engineering:
        'Merancang strategi pemilihan sudut tembak berdasarkan posisi penjaga gawang dan posisi bek penghalang.',
      mathematics:
        'Menghitung sudut tembakan ke tiang gawang, jarak ke garis gawang, energi (Joule), dan persentase akurasi.',
    },
  },
];

export const STEM_LEARNING_TOPICS: StemLearningTopic[] = [
  {
    id: 'science',
    title: 'SCIENCE (Fisika Gerak & Gaya)',
    subtitle: 'Gaya, Gerak Parabola, Gesekan, Momentum & Energi Kinetik',
    explanation:
      'Setiap tendangan sepak bola menerapkan Hukum Newton. Gaya dorong kaki selama kontak singkat menghasilkan impuls (F·Δt) yang mengubah momentum bola (m·v). Saat bola melaju di rumput, gaya gesek memperlambat lajunya; saat bola melambung, gravitasi membentuk lintasan parabola.',
    formulaLabel: 'Energi Kinetik & Hukum II Newton',
    formula: 'Ek = ½ · m · v²   |   F · Δt = m · Δv',
    footballExample:
      'Bola standar bermassa 0,43 kg yang ditendang hingga kecepatan 25 m/s memiliki energi kinetik 134,4 Joule. Mengayun kaki lebih cepat memperbesar Δv sehingga tembakan jauh lebih bertenaga.',
    miniChallenge: {
      question:
        'Jika massa bola 0,43 kg dan kecepatan bola digandakan menjadi 2 kali lipat, maka energi kinetik tendangan menjadi...',
      options: [
        'Tetap sama seperti semula',
        '2 kali lipat lebih besar',
        '4 kali lipat lebih besar',
        'Setengah dari semula',
      ],
      correctIndex: 2,
      feedbackCorrect:
        'Tepat! Karena Ek = ½mv², kecepatan (v) dikuadratkan. Kecepatan 2× menghasilkan energi kinetik 2² = 4× lebih besar!',
      feedbackWrong:
        'Kurang tepat. Ingat rumus Ek = ½mv². Karena v berpangkat dua, jika v menjadi 2×, maka Ek naik menjadi 2² = 4×.',
    },
  },
  {
    id: 'technology',
    title: 'TECHNOLOGY (Teknologi Sepak Bola Modern)',
    subtitle: 'Simulasi 3D, Video Analisis, Goal-Line Technology & Pelacakan Bola',
    explanation:
      'Sepak bola modern memanfaatkan kamera berkecepatan tinggi, sensor posisi bola (Goal-Line Technology), serta animasi gerak 3D untuk menganalisis teknik pemain secara objektif dan menentukan gol sah hingga ketelitian milimeter.',
    formulaLabel: 'Kriteria Sah Garis Gawang (GLT)',
    formula: 'x_bola - r_bola > x_garis_gawang  (100% melewati garis)',
    footballExample:
      'Pada stadion profesional, 7 kamera per gawang melacak koordinat 3D bola secara real-time untuk memberi sinyal otomatis ke jam tangan wasit dalam kurang dari 1 detik.',
    miniChallenge: {
      question:
        'Menurut aturan sepak bola dan sistem Goal-Line Technology, kapan sebuah bola dinyatakan GOL sah?',
      options: [
        'Saat bola baru menyentuh garis gawang',
        'Saat setengah bagian bola melewati garis',
        'Saat seluruh bagian bola melewati garis gawang sepenuhnya',
        'Saat kiper menyentuh bola di depan garis',
      ],
      correctIndex: 2,
      feedbackCorrect:
        'Benar! Seluruh bagian bola (100% diameter) harus melewati garis gawang di antara tiang dan di bawah mistar.',
      feedbackWrong:
        'Belum tepat. Aturan FIFA & Goal-Line Technology mensyaratkan seluruh bagian bola melewati garis gawang sepenuhnya.',
    },
  },
  {
    id: 'engineering',
    title: 'ENGINEERING (Rekayasa Strategi & Jalur)',
    subtitle: 'Merancang Jalur Passing, Rute Dribbling & Sudut Tembak',
    explanation:
      'Prinsip rekayasa (engineering) dalam sepak bola berarti merancang solusi taktis terbaik di bawah batasan ruang dan posisi lawan: memilih rute dribbling terpendek yang aman, membuka segitiga passing, dan mencari sudut tembak bebas.',
    formulaLabel: 'Optimasi Jalur & Efisiensi Ruang',
    formula: 'Efisiensi = (Jarak Lurus / Jarak Tempuh) × Keberhasilan Ruang',
    footballExample:
      'Saat dua bek menutup jalur tengah, pemain merekayasa serangan lewat operan segitiga ke sayap sebelum mengirim umpan tarik (cutback) ke ruang kosong.',
    miniChallenge: {
      question:
        'Jika pemain bertahan menutup jalur tembak lurus ke tengah gawang, strategi rekayasa serangan paling efektif adalah...',
      options: [
        'Menendang sekuat mungkin tepat ke badan bek',
        'Menggeser sudut atau mengoper ke rekan di ruang bebas sebelum menembak',
        'Berhenti membawa bola di tengah lapangan',
        'Menyundul bola yang masih bergulir di rumput',
      ],
      correctIndex: 1,
      feedbackCorrect:
        'Sangat taktis! Menggeser posisi atau memanfaatkan umpan ke rekan membuka sudut tembak baru yang bebas hambatan.',
      feedbackWrong:
        'Kurang efektif. Dalam rekayasa taktik, kita mencari atau menciptakan sudut ruang bebas, bukan menabrak hambatan.',
    },
  },
  {
    id: 'mathematics',
    title: 'MATHEMATICS (Sudut, Jarak, Kecepatan & Statistik)',
    subtitle: 'Trigonometri Sudut Gawang, Kelajuan Gerak & Persentase Akurasi',
    explanation:
      'Matematika membantu mengukur performa secara akurat: menghitung kelajuan lari (v = s/t), sudut tembak ke lebar gawang (7,32 m), serta persentase akurasi passing dan shooting untuk evaluasi latihan.',
    formulaLabel: 'Kecepatan & Sudut Pandang Gawang',
    formula: 'v = s / t   |   Akurasi (%) = (Tepat Sasaran / Total) × 100%',
    footballExample:
      'Jika jarak operan 18 meter ditempuh bola dalam 1,2 detik, kecepatan rata-rata bola adalah 18 / 1,2 = 15 m/s (54 km/jam).',
    miniChallenge: {
      question:
        'Seorang siswa melakukan 20 kali passing dan 16 di antaranya tepat sasaran ke rekan tim. Berapa persentase akurasi passing-nya?',
      options: ['65%', '75%', '80%', '85%'],
      correctIndex: 2,
      feedbackCorrect:
        'Benar! (16 / 20) × 100% = 80%. Perhitungan rasio ini digunakan pelatih untuk menilai konsistensi operan.',
      feedbackWrong:
        'Coba hitung kembali: (16 ÷ 20) × 100% = 0,8 × 100% = 80%.',
    },
  },
];

export const TACTICAL_PROMPTS: TacticalDecisionPrompt[] = [
  {
    id: 'tac_1',
    situation: 'Rekan sayap kanan berlari bebas menuju ruang kosong di depan bek lawan!',
    stemHint: 'Analisis kecepatan lari rekan dan ruang di depan bek (Engineering + Mathematics).',
    options: [
      {
        label: 'Through Pass (Segitiga) ke ruang depan arah lari rekan',
        technique: 'passing',
        isOptimal: true,
        feedback: 'Keputusan tepat! Umpan terobosan memprediksi posisi masa depan rekan (v · t).',
      },
      {
        label: 'Shooting paksa dari jarak 35 meter terhalang 3 bek',
        technique: 'shooting',
        isOptimal: false,
        feedback: 'Peluang gol sangat kecil karena sudut gawang tertutup bek.',
      },
      {
        label: 'Berhenti di tempat tanpa bergerak',
        technique: 'dribbling',
        isOptimal: false,
        feedback: 'Momentum serangan hilang dan lawan sempat menutup ruang.',
      },
    ],
  },
  {
    id: 'tac_2',
    situation: 'Bola umpan silang datang setinggi kepala di kotak penalti dengan penjagaan ketat.',
    stemHint: 'Pertimbangkan keselamatan, posisi dahi, dan arah pantulan bola (Science).',
    options: [
      {
        label: 'Heading dengan Dahi mengarah ke sudut bawah gawang',
        technique: 'heading',
        isOptimal: true,
        feedback: 'Brilian! Dahi kokoh dan arah ke bawah sulit dijangkau penjaga gawang.',
      },
      {
        label: 'Menutup mata dan menyundul dengan bagian atas/ubun-ubun',
        technique: 'heading',
        isOptimal: false,
        feedback: 'Berbahaya dan tidak akurat! Selalu buka mata dan gunakan dahi.',
      },
      {
        label: 'Menendang tinggi di dekat kepala lawan',
        technique: 'shooting',
        isOptimal: false,
        feedback: 'Berisiko pelanggaran kaki terlalu tinggi (dangerous play).',
      },
    ],
  },
  {
    id: 'tac_3',
    situation: 'Kamu berhadapan 1 lawan 1 dengan penjaga gawang yang maju menutup sisi kiri.',
    stemHint: 'Gunakan prinsip sudut ruang bebas dan energi kinetik terkontrol (Math + Science).',
    options: [
      {
        label: 'Shooting placing kaki bagian dalam ke sisi kanan gawang yang terbuka',
        technique: 'shooting',
        isOptimal: true,
        feedback: 'Sempurna! Placing akurat ke ruang terbuka memanfaatkan sudut gawang maksimal.',
      },
      {
        label: 'Menendang lurus tepat ke arah dada penjaga gawang',
        technique: 'shooting',
        isOptimal: false,
        feedback: 'Mudah ditepis karena tidak memanfaatkan ruang sudut terbuka.',
      },
      {
        label: 'Mengoper kembali ke kiper sendiri',
        technique: 'passing',
        isOptimal: false,
        feedback: 'Peluang emas mencetak gol terbuang sia-sia.',
      },
    ],
  },
];

export const TECHNIQUE_QUIZ_BANK: Record<TechniqueId, QuizQuestion[]> = {
  passing: [
    {
      id: 'pq1',
      topic: 'passing',
      stemAspect: 'Teknik',
      question: 'Bagian kaki yang paling sering digunakan untuk passing jarak dekat agar arah bola paling akurat adalah...',
      options: ['Ujung jari kaki', 'Kaki bagian dalam', 'Tumit kaki', 'Telapak kaki bagian belakang'],
      correctIndex: 1,
      explanation: 'Kaki bagian dalam memiliki bidang sentuh paling luas dan rata sehingga kontrol arah operan sangat akurat.',
    },
    {
      id: 'pq2',
      topic: 'passing',
      stemAspect: 'Teknik',
      question: 'Di manakah posisi ideal kaki tumpu saat melakukan passing mendatar?',
      options: [
        'Jauh di belakang bola sekitar 50 cm',
        'Di depan bola menghalangi ayunan',
        'Sejajar di samping bola sekitar 10–15 cm dengan lutut sedikit ditekuk',
        'Menyilangkan kedua kaki di belakang bola',
      ],
      correctIndex: 2,
      explanation: 'Kaki tumpu sejajar di samping bola menjaga keseimbangan tubuh dan mengarahkan sasaran tendangan.',
    },
    {
      id: 'pq3',
      topic: 'passing',
      stemAspect: 'Science',
      question: 'Dalam konsep fisika (Science), dorongan kaki terhadap bola dalam waktu singkat disebut...',
      options: ['Impuls gaya', 'Gaya apung', 'Tekanan hidrostatis', 'Pemuaian'],
      correctIndex: 0,
      explanation: 'Impuls (I = F · Δt) mengubah momentum bola dari diam atau bergerak lambat menjadi melaju ke arah rekan.',
    },
    {
      id: 'pq4',
      topic: 'passing',
      stemAspect: 'Mathematics',
      question: 'Jika bola dioper sejauh 16 meter dan mencapai rekan dalam waktu 0,8 detik, kelajuan rata-rata bola adalah...',
      options: ['12,8 m/s', '16 m/s', '20 m/s', '24 m/s'],
      correctIndex: 2,
      explanation: 'Menggunakan rumus kelajuan v = s / t = 16 / 0,8 = 20 m/s.',
    },
    {
      id: 'pq5',
      topic: 'passing',
      stemAspect: 'Engineering',
      question: 'Ketika dua pemain bertahan menutup jalur lurus ke rekanmu, strategi passing terbaik adalah...',
      options: [
        'Menendang lurus ke kaki bek lawan',
        'Melakukan through pass atau operan segitiga ke ruang kosong di sisi bek',
        'Memegang bola dengan tangan',
        'Menunggu sampai waktu habis',
      ],
      correctIndex: 1,
      explanation: 'Rekayasa jalur operan mencari ruang terbuka agar bola tidak terpotong oleh pemain bertahan.',
    },
  ],
  dribbling: [
    {
      id: 'dq1',
      topic: 'dribbling',
      stemAspect: 'Teknik',
      question: 'Mengapa saat melakukan dribbling bola harus dijaga tetap dekat dengan kaki?',
      options: [
        'Agar bola lebih mudah dikontrol dan tidak mudah direbut lawan',
        'Agar wasit meniup peluit',
        'Supaya pemain tidak bisa berlari',
        'Agar bola berhenti berputar',
      ],
      correctIndex: 0,
      explanation: 'Jarak sentuhan yang pendek membuat pemain cepat mengubah arah atau mengoper saat lawan mendekat.',
    },
    {
      id: 'dq2',
      topic: 'dribbling',
      stemAspect: 'Science',
      question: 'Gaya apa yang menyebabkan bola yang digiring perlahan berhenti jika tidak didorong lagi oleh kaki?',
      options: ['Gaya magnet', 'Gaya gesek antara bola dan rumput lapangan', 'Gaya pegas', 'Gaya listrik'],
      correctIndex: 1,
      explanation: 'Gaya gesek permukaan rumput bekerja berlawanan arah gerak bola sehingga mengurangi kecepatannya.',
    },
    {
      id: 'dq3',
      topic: 'dribbling',
      stemAspect: 'Teknik',
      question: 'Sikap tubuh yang tepat saat menggiring bola melewati rintangan cone zig-zag adalah...',
      options: [
        'Badan kaku tegak lurus ke belakang',
        'Kedua tangan terlipat di dada',
        'Lutut sedikit ditekuk dan badan agak condong ke depan untuk menjaga keseimbangan',
        'Mata terpejam mengikuti langkah',
      ],
      correctIndex: 2,
      explanation: 'Titik berat tubuh yang sedikit rendah dan lentur memudahkan perubahan arah cepat tanpa terjatuh.',
    },
    {
      id: 'dq4',
      topic: 'dribbling',
      stemAspect: 'Science',
      question: 'Jika seorang pemain bermassa 50 kg berlari sambil menggiring bola dengan kecepatan 6 m/s, momentumnya adalah...',
      options: ['56 kg·m/s', '150 kg·m/s', '300 kg·m/s', '600 kg·m/s'],
      correctIndex: 2,
      explanation: 'Momentum p = m × v = 50 kg × 6 m/s = 300 kg·m/s.',
    },
    {
      id: 'dq5',
      topic: 'dribbling',
      stemAspect: 'Mathematics',
      question: 'Pemain menempuh lintasan dribbling 40 meter dalam waktu 8 detik. Kecepatan rata-ratanya adalah...',
      options: ['4 m/s', '5 m/s', '6 m/s', '8 m/s'],
      correctIndex: 1,
      explanation: 'Kecepatan rata-rata v = jarak / waktu = 40 m / 8 s = 5 m/s.',
    },
  ],
  heading: [
    {
      id: 'hq1',
      topic: 'heading',
      stemAspect: 'Teknik',
      question: 'Bagian kepala manakah yang paling tepat dan aman digunakan untuk melakukan heading?',
      options: ['Ubun-ubun (bagian atas)', 'Bagian belakang kepala', 'Dahi (bagian depan atas alis)', 'Pelipis samping'],
      correctIndex: 2,
      explanation: 'Tulang dahi (frontal) paling tebal dan kuat serta memungkinkan mata tetap melihat bola dengan jelas.',
    },
    {
      id: 'hq2',
      topic: 'heading',
      stemAspect: 'Teknik',
      question: 'Tindakan keselamatan terpenting saat akan melakukan heading adalah...',
      options: [
        'Menutup mata dan melemaskan leher',
        'Membuka mata mengikuti bola, mengunci otot leher, dan mendorong dari otot perut-punggung',
        'Menunggu bola mengenai hidung',
        'Melakukan sundulan berulang-ulang tanpa jeda',
      ],
      correctIndex: 1,
      explanation: 'Mengunci leher dan menjaga mata tetap terbuka melindungi kepala dari cedera serta menjaga akurasi.',
    },
    {
      id: 'hq3',
      topic: 'heading',
      stemAspect: 'Science',
      question: 'Lintasan bola lambung yang dikirim pelatih menuju pemain berbentuk lengkungan yang disebut gerak...',
      options: ['Gerak melingkar beraturan', 'Gerak parabola akibat gravitasi', 'Gerak lurus beraturan', 'Gerak harmonik'],
      correctIndex: 1,
      explanation: 'Bola di udara dipengaruhi kecepatan awal dan percepatan gravitasi ke bawah sehingga membentuk parabola.',
    },
    {
      id: 'hq4',
      topic: 'heading',
      stemAspect: 'Engineering',
      question: 'Jika ingin mengarahkan sundulan menjadi gol ke pojok bawah gawang dari bola silang tinggi, posisi dahi harus...',
      options: [
        'Menghadap lurus ke langit',
        'Sedikit menunduk mengarahkan pantulan bola ke bawah menuju sudut gawang',
        'Menghadap ke belakang lapangan',
        'Diam tanpa tolakan tubuh',
      ],
      correctIndex: 1,
      explanation: 'Mengarahkan bola memantul ke bawah membuat bola lebih cepat melewati jangkauan tangan kiper.',
    },
    {
      id: 'hq5',
      topic: 'heading',
      stemAspect: 'Technology',
      question: 'Mengapa simulasi 3D slow-motion sangat membantu dalam belajar heading bagi siswa SMP?',
      options: [
        'Agar siswa tidak perlu berlatih terlalu sering dengan benturan fisik di kepala',
        'Untuk mengganti bola dengan batu',
        'Agar bola tidak terkena gravitasi',
        'Supaya pertandingan berlangsung tanpa wasit',
      ],
      correctIndex: 0,
      explanation: 'Simulasi 3D membantu memahami timing, sudut dahi, dan postur aman tanpa membebani kepala secara berlebihan.',
    },
  ],
  shooting: [
    {
      id: 'sq1',
      topic: 'shooting',
      stemAspect: 'Teknik',
      question: 'Bagian kaki yang umum digunakan untuk menghasilkan tendangan shooting yang sangat keras dan bertenaga adalah...',
      options: ['Tumit', 'Punggung kaki (kura-kura kaki)', 'Sisi luar jari kelingking', 'Betis'],
      correctIndex: 1,
      explanation: 'Punggung kaki memungkinkan ayunan penuh sendi pinggul dan lutut sehingga transfer energi ke bola maksimal.',
    },
    {
      id: 'sq2',
      topic: 'shooting',
      stemAspect: 'Teknik',
      question: 'Apa akibatnya jika saat shooting posisi badan terlalu condong ke belakang?',
      options: [
        'Bola cenderung melambung tinggi di atas mistar gawang',
        'Bola akan bergulir sangat pelan di rumput',
        'Bola otomatis berbelok ke belakang',
        'Kecepatan lari meningkat dua kali lipat',
      ],
      correctIndex: 0,
      explanation: 'Badan condong ke belakang membuat kaki menyentuh bagian bawah bola dengan sudut elevasi terlalu besar.',
    },
    {
      id: 'sq3',
      topic: 'shooting',
      stemAspect: 'Science',
      question: 'Bentuk energi yang dimiliki bola sesaat setelah meluncur kencang hasil tendangan shooting adalah...',
      options: ['Energi potensial kimia', 'Energi kinetik', 'Energi nuklir', 'Energi panas matahari'],
      correctIndex: 1,
      explanation: 'Benda bermassa yang bergerak memiliki energi kinetik sebesar Ek = ½mv².',
    },
    {
      id: 'sq4',
      topic: 'shooting',
      stemAspect: 'Engineering',
      question: 'Ketika kiper berdiri agak maju ke sisi kiri gawang, keputusan shooting paling cerdas adalah...',
      options: [
        'Menembak tepat ke tangan kiper',
        'Membidik sudut kanan gawang yang lebih terbuka',
        'Menendang keluar lapangan',
        'Menunggu bek lawan datang merebut bola',
      ],
      correctIndex: 1,
      explanation: 'Mengamati posisi kiper lalu menembak ke sisi berlawanan memaksimalkan peluang bola masuk ke jaring.',
    },
    {
      id: 'sq5',
      topic: 'shooting',
      stemAspect: 'Mathematics',
      question: 'Dari 10 percobaan shooting, 7 tembakan tepat mengarah ke gawang dan 4 menjadi gol. Persentase tembakan tepat sasaran (on target) adalah...',
      options: ['40%', '50%', '70%', '90%'],
      correctIndex: 2,
      explanation: 'Tembakan tepat sasaran = (7 / 10) × 100% = 70%.',
    },
  ],
};

// 20-question Final Evaluation combining all 4 techniques + STEM concepts
export const FINAL_EVALUATION_QUESTIONS: QuizQuestion[] = [
  ...TECHNIQUE_QUIZ_BANK.passing,
  ...TECHNIQUE_QUIZ_BANK.dribbling,
  ...TECHNIQUE_QUIZ_BANK.heading,
  ...TECHNIQUE_QUIZ_BANK.shooting,
];
