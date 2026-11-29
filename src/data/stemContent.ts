export interface StemPillar {
  id: 'science' | 'technology' | 'engineering' | 'mathematics';
  code: string;
  label: string;
  focus: string;
  summary: string;
  formulaLabel: string;
  formula: string;
  learningGoal: string;
  gameConnection: string;
}

export interface ProjectilePreset {
  id: string;
  label: string;
  angleDeg: number;
  velocityMs: number;
  spinLevel: number;
  targetDistM: number;
  note: string;
}

export interface TechniqueBiomechanics {
  id: 'passing' | 'dribbling' | 'shooting' | 'stopping' | 'heading';
  name: string;
  stemDomain: string;
  physicsConcept: string;
  formula: string;
  defaultContactTimeMs: number;
  optimalContactRangeMs: [number, number];
  massKg: number;
  deltaVMs: number;
  restitution: number;
  engineeringDesign: string;
  biomechanicsNote: string;
  keyChecklist: string[];
}

export interface StemQuestion {
  id: string;
  pillar: 'Science' | 'Technology' | 'Engineering' | 'Mathematics';
  topic: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const TURBO_PITCH_CHASE_URL =
  '/assets/aistudio/turbo_pitch_chase_game_kejaran_mobil_sport_teknik_sepak_bola_d0fe703b.html';

export const STEM_PILLARS: StemPillar[] = [
  {
    id: 'science',
    code: 'S',
    label: 'Sains (Fisika Gerak)',
    focus: 'Kinematika GLB/GLBB, Gerak Parabola & Hukum Newton',
    summary:
      'Menganalisis percepatan mobil sport saat mengaktifkan turbo, gaya gesek udara pada bola yang melayang, serta perubahan momentum pada saat menendang maupun meredam laju bola.',
    formulaLabel: 'Hukum II Newton & Impuls',
    formula: 'F = m · a   |   I = F · Δt = m · Δv',
    learningGoal:
      'Siswa mampu menghubungkan percepatan sesaat dan perubahan momentum dengan hasil gerak di lintasan maupun lapangan.',
    gameConnection:
      'Dalam Turbo Pitch Chase, menjawab kuis dengan benar memicu Turbo Boost yang menaikkan percepatan mobil sport agar jarak ke mobil polisi kembali melebar.'
  },
  {
    id: 'technology',
    code: 'T',
    label: 'Teknologi (Sensor & Telemetri)',
    focus: 'Pemantauan Jarak Real-Time, GPS & Umpan Balik Digital',
    summary:
      'Memahami bagaimana sistem telemetri mengukur jarak aman kejaran secara kontinu, memvisualisasikan zona aman vs zona bahaya, serta merekam akurasi penguasaan lima teknik dasar.',
    formulaLabel: 'Laju Perubahan Posisi',
    formula: 'v(t) = Δs / Δt   |   Δd = s_sport − s_polisi',
    learningGoal:
      'Siswa mampu membaca grafik jarak-waktu (s-t) dan menafsirkan ambang batas aman pada sistem pemantauan berbasis sensor.',
    gameConnection:
      'HUD pada arena balap bekerja seperti sistem telemetri olahraga modern yang melacak jarak polisi (m), cadangan energi turbo (%), dan skor akurasi.'
  },
  {
    id: 'engineering',
    code: 'E',
    label: 'Rekayasa (Biomekanika & Desain)',
    focus: 'Aerodinamika Bola, Struktur Sepatu & Redaman Tumbukan',
    summary:
      'Mengkaji rekayasa panel bola sepak untuk mengurangi turbulensi udara (Efek Magnus) serta desain sol dan bantalan yang memperpanjang waktu kontak saat melakukan stopping.',
    formulaLabel: 'Efisiensi Redaman Gaya Kontak',
    formula: 'F_rata = Δp / Δt   (Δt diperbesar → F_kejut mengecil)',
    learningGoal:
      'Siswa mampu merancang teknik sentuhan tubuh yang aman dan efisien dengan memanipulasi waktu kontak dan bidang sentuh.',
    gameConnection:
      'Pemilihan kaki bagian dalam untuk passing (bidang rata luas) dan punggung kaki untuk shooting mencerminkan prinsip optimasi bidang kontak dalam rekayasa.'
  },
  {
    id: 'mathematics',
    code: 'M',
    label: 'Matematika (Geometri & Rasio)',
    focus: 'Trigonometri Sudut Elevasi, Parabola & Persamaan Titik Temu',
    summary:
      'Menghitung jarak jangkauan maksimum tendangan menggunakan fungsi sinus sudut ganda serta memecahkan persamaan kuadrat untuk memprediksi kapan mobil polisi menyusul mobil sport.',
    formulaLabel: 'Jangkauan Proyektil & Titik Kejar',
    formula: 'R = (v₀² · sin 2θ) / g   |   s₁(t) = s₂(t)',
    learningGoal:
      'Siswa mampu menggunakan sudut elevasi, vektor kecepatan, dan fungsi kuadrat untuk menentukan strategi gerak paling optimal.',
    gameConnection:
      'Menjaga jarak di atas 0 m hingga garis finis 1.500 m pada Stage 4 adalah persoalan pertidaksamaan jarak kumulatif terhadap waktu.'
  }
];

export const PROJECTILE_PRESETS: ProjectilePreset[] = [
  {
    id: 'passing-ground',
    label: 'Passing Datar',
    angleDeg: 14,
    velocityMs: 18,
    spinLevel: 1,
    targetDistM: 15,
    note: 'Sudut rendah dengan bidang kaki bagian dalam menghasilkan umpan cepat dan mudah dikontrol rekan.'
  },
  {
    id: 'optimal-shot',
    label: 'Shooting 45°',
    angleDeg: 45,
    velocityMs: 24,
    spinLevel: 2,
    targetDistM: 52,
    note: 'Pada kondisi tanpa hambatan udara signifikan, sudut 45° memaksimalkan jangkauan horizontal tendangan.'
  },
  {
    id: 'curve-freekick',
    label: 'Tendangan Efek Magnus',
    angleDeg: 28,
    velocityMs: 26,
    spinLevel: 8,
    targetDistM: 38,
    note: 'Putaran bola (spin) tinggi memicu gaya angkat Magnus akibat perbedaan tekanan udara di sisi atas dan bawah bola.'
  },
  {
    id: 'high-header-cross',
    label: 'Umpan Lambung Heading',
    angleDeg: 58,
    velocityMs: 21,
    spinLevel: 3,
    targetDistM: 34,
    note: 'Sudut elevasi tinggi memperpanjang waktu melayang di udara sehingga penyerang sempat memosisikan dahi untuk heading.'
  }
];

export const TECHNIQUE_BIOMECHANICS: TechniqueBiomechanics[] = [
  {
    id: 'passing',
    name: 'Passing (Mengumpan)',
    stemDomain: 'Geometri Bidang Kontak · Momentum Linear',
    physicsConcept:
      'Kaki bagian dalam membentuk permukaan datar yang tegak lurus arah sasaran sehingga vektor gaya dorong langsung searah target.',
    formula: 'p = m · v   |   Jangkauan datar akurat saat θ rendah',
    defaultContactTimeMs: 45,
    optimalContactRangeMs: [35, 65],
    massKg: 0.43,
    deltaVMs: 15,
    restitution: 0.82,
    engineeringDesign:
      'Tekstur mikro pada bagian dalam sepatu bola meningkatkan koefisien gesek statis dengan kulit sintetis bola agar arah umpan tidak meleset saat lapangan basah.',
    biomechanicsNote:
      'Kaki tumpu di samping bola menjaga titik berat tubuh tetap di tengah sehingga ayunan tungkai seperti bandul fisis bekerja stabil.',
    keyChecklist: [
      'Posisikan kaki tumpu sejajar bola dengan lutut sedikit ditekuk.',
      'Kunci pergelangan kaki agar bidang kaki bagian dalam tetap kaku dan rata.',
      'Arahkan gerak lanjut (follow through) lurus menuju rekan setim.'
    ]
  },
  {
    id: 'dribbling',
    name: 'Dribbling (Menggiring)',
    stemDomain: 'Stabilitas Pusat Massa · Frekuensi Impuls Kecil',
    physicsConcept:
      'Dribbling efektif bukan satu tendangan kuat, melainkan rangkaian impuls kecil berulang dengan Δv terukur agar bola tetap berada di dalam radius kendali.',
    formula: 'I_kecil = m · Δv_kecil   |   Stabilitas ∝ 1 / tinggi pusat massa',
    defaultContactTimeMs: 55,
    optimalContactRangeMs: [40, 75],
    massKg: 0.43,
    deltaVMs: 4.5,
    restitution: 0.78,
    engineeringDesign:
      'Pul (stud) sepatu berbentuk kerucut di bagian depan dirancang untuk membagi gaya reaksi tanah secara merata saat perubahan arah mendadak (zig-zag).',
    biomechanicsNote:
      'Menekuk lutut menurunkan pusat gravitasi (center of mass) pemain sehingga momen inersia rotasi mengecil dan manuver menghindar jauh lebih cepat.',
    keyChecklist: [
      'Gunakan sentuhan ringan dengan punggung kaki atau sisi luar.',
      'Pertahankan jarak bola di bawah 1 meter dari kaki tumpu.',
      'Angkat pandangan secara berkala untuk memantau ruang bebas.'
    ]
  },
  {
    id: 'shooting',
    name: 'Shooting (Menendang ke Gawang)',
    stemDomain: 'Transfer Energi Kinetik · Punggung Kaki',
    physicsConcept:
      'Ayunan pinggul dan lutut mempercepat kecepatan sudut tungkai sehingga punggung kaki mentransfer energi kinetik maksimal ke bola.',
    formula: 'E_k = ½ · m · v²   |   F = (m · Δv) / Δt',
    defaultContactTimeMs: 18,
    optimalContactRangeMs: [12, 26],
    massKg: 0.43,
    deltaVMs: 28,
    restitution: 0.88,
    engineeringDesign:
      'Bola modern berpanel termal (thermally bonded) menjaga kebulatan simetris pada kecepatan di atas 90 km/jam agar lintasan tidak berosilasi tak terduga.',
    biomechanicsNote:
      'Waktu kontak sangat singkat (~15–20 ms) dengan perubahan kecepatan besar menghasilkan gaya pukul puncak di atas 600 N ke pusat massa bola.',
    keyChecklist: [
      'Condongkan tubuh sedikit ke depan agar bola tidak melambung terlalu tinggi.',
      'Sentuh bagian tengah bola menggunakan punggung kaki (area tali sepatu).',
      'Lakukan ayunan penuh dari pangkal paha hingga gerak lanjut.'
    ]
  },
  {
    id: 'stopping',
    name: 'Stopping / Controlling (Mengontrol Bola)',
    stemDomain: 'Redaman Impuls · Pengendalian Koefisien Pantul',
    physicsConcept:
      'Untuk menghentikan bola berkecepatan tinggi tanpa memantul liar, pemain menarik kaki/tubuh searah datangnya bola guna memperbesar Δt sehingga gaya kejut F turun drastis.',
    formula: 'F = Δp / Δt   →   Perbesar Δt agar F pantul minimal',
    defaultContactTimeMs: 140,
    optimalContactRangeMs: [100, 220],
    massKg: 0.43,
    deltaVMs: 16,
    restitution: 0.25,
    engineeringDesign:
      'Prinsip yang sama dipakai pada zona remuk (crumple zone) mobil dan busa helm: memperpanjang durasi perlambatan menurunkan gaya puncak pada objek.',
    biomechanicsNote:
      'Jika kaki dikeraskan (Δt ≈ 20 ms), gaya pantul bisa melebihi 340 N dan bola mental menjauh. Dengan menarik kaki (Δt ≈ 150 ms), gaya turun menjadi ~45 N.',
    keyChecklist: [
      'Amati lintasan bola dan posisikan tubuh di jalur datangnya bola.',
      'Lempaskan ketegangan otot sesaat sebelum kontak terjadi.',
      'Tarik mundur bagian pengontrol (kaki/dada) tepat saat bola menyentuh.'
    ]
  },
  {
    id: 'heading',
    name: 'Heading (Menyundul Bola)',
    stemDomain: 'Hukum Pantulan · Keselamatan Biomekanika Leher',
    physicsConcept:
      'Dahi (tulang frontal) merupakan bagian tengkorak terkuat. Mengunci otot leher menyatukan massa kepala dengan batang tubuh sehingga mengurangi percepatan balik pada otak.',
    formula: 'm_efektif ↑  →  a_kepala = F / m_efektif ↓',
    defaultContactTimeMs: 32,
    optimalContactRangeMs: [24, 48],
    massKg: 0.43,
    deltaVMs: 18,
    restitution: 0.72,
    engineeringDesign:
      'Standar tekanan angin bola (0,6–1,1 atm) dan material busa dalam bola dirancang untuk menjaga beban benturan tetap di bawah ambang cedera kepala.',
    biomechanicsNote:
      'Mata harus tetap terbuka untuk menentukan sudut pantulan yang tepat, sementara lengkungan punggung bekerja seperti pegas mekanis.',
    keyChecklist: [
      'Pertahankan mata terbuka dan fokus ke bola hingga titik kontak.',
      'Gunakan bagian dahi (kening), bukan ubun-ubun atau belakang kepala.',
      'Kencangkan otot leher dan dorong dengan ayunan tubuh dari pinggang.'
    ]
  }
];

export const STEM_QUESTIONS: StemQuestion[] = [
  {
    id: 'q1',
    pillar: 'Science',
    topic: 'Impuls & Teknik Stopping',
    prompt:
      'Sebuah bola bermassa 0,43 kg datang dengan kecepatan 16 m/s. Mengapa menarik kaki ke belakang saat melakukan stopping/controlling membuat bola lebih mudah dikuasai?',
    options: [
      'Karena memperbesar waktu kontak (Δt) sehingga gaya pantul rata-rata (F) mengecil',
      'Karena massa bola berkurang drastis saat menyentuh sepatu',
      'Karena gaya gravitasi menghilang selama bola berada di kaki'
    ],
    correctIndex: 0,
    explanation:
      'Berdasarkan hukum impuls I = F · Δt = Δp, untuk perubahan momentum (Δp) yang sama, memperpanjang waktu kontak Δt akan memperkecil gaya reaksi F sehingga bola tidak memantul liar.'
  },
  {
    id: 'q2',
    pillar: 'Mathematics',
    topic: 'Kinematika Kejaran (Mobil Sport vs Polisi)',
    prompt:
      'Dalam game Turbo Pitch Chase, mobil sport melaju konstan 24 m/s dan berada 60 m di depan mobil polisi yang mengejar dengan kecepatan efektif 30 m/s. Berapa lama waktu yang dibutuhkan polisi untuk menyusul jika pemain tidak mengaktifkan Turbo?',
    options: ['6 detik', '10 detik', '15 detik'],
    correctIndex: 1,
    explanation:
      'Kecepatan relatif pendekatan adalah Δv = 30 − 24 = 6 m/s. Waktu susul t = jarak awal / Δv = 60 m / 6 m/s = 10 detik.'
  },
  {
    id: 'q3',
    pillar: 'Mathematics',
    topic: 'Sudut Elevasi Tendangan (Shooting)',
    prompt:
      'Jika hambatan udara diabaikan, sudut elevasi tendangan berapakah yang menghasilkan jarak mendatar (R) terjauh untuk kecepatan awal v₀ yang sama?',
    options: ['30°', '45°', '60°'],
    correctIndex: 1,
    explanation:
      'Pada rumus jangkauan proyektil R = (v₀² · sin 2θ) / g, nilai sin 2θ mencapai maksimum (= 1) ketika 2θ = 90°, yaitu pada sudut θ = 45°.'
  },
  {
    id: 'q4',
    pillar: 'Engineering',
    topic: 'Desain Bidang Kontak pada Passing',
    prompt:
      'Mengapa kaki bagian dalam dipilih secara biomekanika dan rekayasa untuk passing jarak pendek dibanding ujung jari kaki?',
    options: [
      'Memiliki luas bidang kontak yang lebar dan rata sehingga mengurangi galat sudut arah',
      'Menghasilkan putaran acak yang lebih besar di udara',
      'Mengurangi energi kinetik hingga nol sebelum bola bergerak'
    ],
    correctIndex: 0,
    explanation:
      'Permukaan kaki bagian dalam lebih datar dan luas dibanding ujung jari kaki, sehingga kesalahan posisi kontak beberapa milimeter tidak langsung membelokkan vektor arah umpan.'
  },
  {
    id: 'q5',
    pillar: 'Science',
    topic: 'Energi Kinetik Shooting',
    prompt:
      'Jika kecepatan tendangan shooting meningkat 2 kali lipat (dari 12 m/s menjadi 24 m/s) untuk bola bermassa tetap, bagaimana perubahan energi kinetiknya?',
    options: [
      'Tetap sama besar',
      'Menjadi 2 kali lebih besar',
      'Menjadi 4 kali lebih besar'
    ],
    correctIndex: 2,
    explanation:
      'Energi kinetik dirumuskan E_k = ½ · m · v². Karena v dikuadratkan, menggandakan kecepatan (2v) menghasilkan (2)² = 4 kali energi kinetik.'
  },
  {
    id: 'q6',
    pillar: 'Technology',
    topic: 'Sistem Telemetri & Keamanan Heading',
    prompt:
      'Mengapa pada teknik heading pemain dianjurkan menyundul menggunakan dahi sambil mengunci otot leher?',
    options: [
      'Agar kepala tidak ikut menyatu dengan tubuh saat benturan',
      'Menggabungkan massa efektif kepala dengan tubuh sehingga percepatan kejut berkurang serta memakai tulang frontal yang paling kuat',
      'Memperbesar koefisien pantul ke bagian belakang tengkorak'
    ],
    correctIndex: 1,
    explanation:
      'Mengunci otot leher menaikkan massa efektif sistem penahan benturan (m_efektif), sehingga percepatan balik kepala (a = F/m) lebih rendah dan tulang dahi mampu menahan gaya impak dengan aman.'
  }
];

export type GlossaryCategory =
  | 'Fisika & Kinematika'
  | 'Biomekanika & Rekayasa'
  | 'Teknik Sepak Bola';

export interface GlossaryEntry {
  id: string;
  term: string;
  symbol?: string;
  category: GlossaryCategory;
  formula?: string;
  definition: string;
  application: string;
}

export const STEM_GLOSSARY: GlossaryEntry[] = [
  {
    id: 'glb',
    term: 'Gerak Lurus Beraturan (GLB)',
    symbol: 'v konstan',
    category: 'Fisika & Kinematika',
    formula: 's(t) = s₀ + v · t',
    definition:
      'Gerak benda pada lintasan lurus dengan kecepatan tetap (percepatan a = 0), sehingga grafik posisi terhadap waktu (s-t) berbentuk garis lurus.',
    application:
      'Digunakan pada kurva kecepatan konstan mobil sport sebelum mengaktifkan Turbo Boost di Laboratorium Kinematika.'
  },
  {
    id: 'glbb',
    term: 'Gerak Lurus Berubah Beraturan (GLBB)',
    symbol: 'a konstan',
    category: 'Fisika & Kinematika',
    formula: 's(t) = v₀ · t + ½ · a · t²',
    definition:
      'Gerak benda pada lintasan lurus yang kecepatannya berubah secara teratur akibat percepatan tetap, membentuk kurva kuadratik pada grafik s-t.',
    application:
      'Menggambarkan mobil polisi yang terus mempercepat laju untuk mengejar mobil sport di lintasan Turbo Pitch Chase.'
  },
  {
    id: 'parabola',
    term: 'Gerak Parabola (Proyektil)',
    symbol: 'θ, v₀, R',
    category: 'Fisika & Kinematika',
    formula: 'R = (v₀² · sin 2θ) / g',
    definition:
      'Perpaduan gerak horizontal (GLB pada sumbu-x) dan gerak vertikal yang dipengaruhi gravitasi (GLBB pada sumbu-y) sehingga membentuk lintasan melengkung.',
    application:
      'Menentukan apakah tendangan shooting mampu melewati penjaga gawang tanpa melambung di atas mistar setinggi 2,44 m.'
  },
  {
    id: 'magnus',
    term: 'Efek Magnus',
    symbol: 'ω (spin)',
    category: 'Fisika & Kinematika',
    definition:
      'Timbulnya gaya angkat atau belok tegak lurus arah gerak pada bola yang berputar akibat perbedaan kecepatan aliran udara dan tekanan di kedua sisi bola.',
    application:
      'Dapat diamati saat menaikkan slider Putaran Efek Magnus pada simulasi tendangan bebas melengkung.'
  },
  {
    id: 'energi-kinetik',
    term: 'Energi Kinetik',
    symbol: 'Ek (Joule)',
    category: 'Fisika & Kinematika',
    formula: 'Ek = ½ · m · v²',
    definition:
      'Energi yang dimiliki benda bermassa m karena geraknya dengan kelajuan v. Menggandakan kecepatan bola meningkatkan energi kinetiknya empat kali lipat.',
    application:
      'Menjelaskan mengapa peningkatan kecepatan awal tendangan menghasilkan laju bola yang jauh lebih sulit ditahan kiper.'
  },
  {
    id: 'impuls',
    term: 'Impuls & Perubahan Momentum',
    symbol: 'I, Δp (N·s)',
    category: 'Biomekanika & Rekayasa',
    formula: 'I = F · Δt = m · Δv',
    definition:
      'Hasil kali gaya rata-rata dengan selang waktu kontak yang menyebabkan perubahan momentum suatu benda.',
    application:
      'Menjadi dasar eksperimen di Laboratorium Biomekanika untuk membandingkan tendangan keras (Δt singkat) dan kontrol lembut (Δt panjang).'
  },
  {
    id: 'waktu-kontak',
    term: 'Redaman Gaya Kontak',
    symbol: 'Δt (ms)',
    category: 'Biomekanika & Rekayasa',
    formula: 'F_rata = Δp / Δt',
    definition:
      'Prinsip mekanika yang memperbesar durasi sentuhan (Δt) saat menangkap atau menghentikan objek guna menurunkan gaya kejut puncak (F).',
    application:
      'Diterapkan saat menarik kaki pada teknik stopping bola serta prinsip desain zona remuk (crumple zone) kendaraan.'
  },
  {
    id: 'restitusi',
    term: 'Koefisien Restitusi',
    symbol: 'e (0–1)',
    category: 'Biomekanika & Rekayasa',
    formula: 'e = |v₁′ − v₂′| / |v₁ − v₂|',
    definition:
      'Bilangan tak berdimensi yang menyatakan tingkat kelentingan tumbukan. Nilai mendekati 1 berarti pantulan sangat elastis, sedangkan mendekati 0 berarti teredam.',
    application:
      'Teknik shooting membutuhkan koefisien pantul tinggi (e ≈ 0,88), sementara stopping sengaja meredamnya (e ≈ 0,25).'
  },
  {
    id: 'pusat-massa',
    term: 'Stabilitas Pusat Massa',
    symbol: 'CoM',
    category: 'Biomekanika & Rekayasa',
    definition:
      'Titik kesetimbangan seluruh distribusi massa tubuh. Menurunkan posisi pusat massa dengan menekuk lutut meningkatkan kestabilan saat bermanuver cepat.',
    application:
      'Membantu pemain menjaga keseimbangan ketika melakukan dribbling zig-zag menghindari tekel lawan.'
  },
  {
    id: 'passing',
    term: 'Passing (Mengumpan)',
    category: 'Teknik Sepak Bola',
    definition:
      'Teknik mengoper bola secara terarah kepada rekan setim menggunakan kaki bagian dalam karena bidang sentuhnya paling lebar dan stabil.',
    application:
      'Dalam game Turbo Pitch Chase, menangkap bola bertanda Passing memicu kuis tentang posisi kaki tumpu dan bidang kontak datar.'
  },
  {
    id: 'dribbling',
    term: 'Dribbling (Menggiring)',
    category: 'Teknik Sepak Bola',
    definition:
      'Teknik membawa bola sambil berlari menggunakan rangkaian sentuhan ringan dan terukur agar bola tetap berada di dalam radius penguasaan kaki.',
    application:
      'Serupa dengan kontrol perpindahan jalur lincah mobil sport saat menghindari kerucut latihan dan blokade jalan.'
  },
  {
    id: 'shooting',
    term: 'Shooting (Menendang ke Gawang)',
    category: 'Teknik Sepak Bola',
    definition:
      'Tendangan bertenaga ke arah sasaran gawang dengan memanfaatkan punggung kaki (kura-kura kaki) dan gerak lanjut penuh (follow through).',
    application:
      'Terhubung dengan simulasi sudut elevasi 45° dan tombol Turbo/Tendang di arena balap untuk menyingkirkan rintangan.'
  },
  {
    id: 'stopping',
    term: 'Stopping / Controlling',
    category: 'Teknik Sepak Bola',
    definition:
      'Teknik menghentikan dan menguasai laju bola datang dengan kaki bagian dalam, telapak kaki, atau dada sambil sedikit menarik bagian penahan.',
    application:
      'Contoh langsung penerapan hukum impuls (memperpanjang Δt) agar bola tidak memantul liar menjauhi kaki.'
  },
  {
    id: 'heading',
    term: 'Heading (Menyundul Bola)',
    category: 'Teknik Sepak Bola',
    definition:
      'Teknik memainkan bola di udara menggunakan dahi (tulang frontal) dengan mata terbuka serta otot leher terkunci untuk menjaga arah dan keselamatan.',
    application:
      'Mengunci otot leher menyatukan massa efektif kepala dan batang tubuh sehingga percepatan kejut berkurang.'
  }
];

