import type {
  ContextEvidenceCard,
  FactorId,
  MagnitudeComparisonRow,
  PillarId,
  WellbeingFactor,
  WellbeingPillar,
} from '../types/wellbeing';

export const REPORT_METADATA = {
  title: 'Què determina el benestar de les persones? Una síntesi de l’evidència científica',
  date: 'Desembre de 2026',
  disclaimerShort:
    'Eina de suport als hàbits quotidians basada en evidència científica general. No substitueix professionals de la salut física o mental ni ofereix diagnòstics.',
  disclaimerLong:
    'Aquesta aplicació recull patrons poblacionals de la recerca científica per ajudar-te a cuidar hàbits quotidians. No és un servei mèdic ni psicològic, no fa diagnòstics ni prescripcions i no substitueix l’atenció de professionals de la salut física o mental. Si estàs passant per un malestar persistent, angoixa intensa o dificultats importants, demana ajuda professional.',
};

export const WELLBEING_PILLARS: WellbeingPillar[] = [
  {
    id: 'relacions',
    name: 'Relacions i comunitat',
    shortName: 'Relacions',
    description:
      'El factor individual amb l’evidència més robusta i una de les magnituds més grans de tota la literatura científica.',
    accentHex: '#2A5C4F',
    softBgClass: 'bg-[#E8F1EE]',
    badgeClass: 'bg-[#E8F1EE] text-[#1E463B] border-[#C5DDD5]',
  },
  {
    id: 'salut',
    name: 'Cos i salut quotidiana',
    shortName: 'Cos i salut',
    description:
      'Son, moviment i alimentació tenen efectes petits però causals i acumulatius sobre l’ànim, la salut mental i la longevitat.',
    accentHex: '#3D6B59',
    softBgClass: 'bg-[#EAF2EA]',
    badgeClass: 'bg-[#EAF2EA] text-[#284D38] border-[#C8DFCA]',
  },
  {
    id: 'ment',
    name: 'Ment, sentit i pràctiques psicològiques',
    shortName: 'Ment i sentit',
    description:
      'Intervencions psicològiques, propòsit i aprenentatge aporten millores reals tot i que modestes, complementàries a les condicions de vida.',
    accentHex: '#8A5E1E',
    softBgClass: 'bg-[#F7F0E2]',
    badgeClass: 'bg-[#F7F0E2] text-[#694512] border-[#E6D5B3]',
  },
  {
    id: 'entorn',
    name: 'Entorn i hàbits digitals',
    shortName: 'Entorn i digital',
    description:
      'El contacte regular amb espais verds i un ús intencionat de les pantalles modelen el context quotidià del benestar.',
    accentHex: '#A65336',
    softBgClass: 'bg-[#F9ECE7]',
    badgeClass: 'bg-[#F9ECE7] text-[#7D3A22] border-[#E8C9BD]',
  },
];

export const WELLBEING_FACTORS: WellbeingFactor[] = [
  {
    id: 'vincles_suport',
    pillarId: 'relacions',
    name: 'Vincles significatius i suport social',
    shortName: 'Vincles socials',
    evidencePriorityRank: 9,
    questionPrompt: 'Com sents la qualitat dels teus vincles propers i la sensació de tenir algú amb qui comptar?',
    lowAnchor: 'Em sento força sol/a o desconnectat/da',
    highAnchor: 'Tinc vincles sòlids i suport mutu',
    evidenceSummary:
      'Una metaanàlisi de 148 estudis i 308.849 participants associa les relacions socials fortes amb un 50% més de probabilitats de supervivència (OR = 1,50; OR = 1,91 en integració social complexa), un efecte comparable als principals factors de risc clàssics. La soledat percebuda té un risc propi (HR = 1,22) independent de viure sol.',
    effectSizeLabel: 'OR = 1,50 supervivència · HR = 1,22 soledat',
    causalSupport: 'Metaanàlisis i cohorts llargues (majoritàriament observacional; consistència molt alta)',
    strength: 'molt-alta',
    strengthLabel: 'Solidesa molt alta',
    caveats:
      'L’Estudi Harvard (des del 1938) mostra que la satisfacció relacional prediu millor la salut als 80 anys que el colesterol als 50, però és observacional. Qualitat importa més que quantitat: es pot estar envoltat de gent i sentir-se sol.',
    citations: [
      { label: 'PLOS Medicine (148 estudis)', url: 'https://dx.plos.org/10.1371/journal.pmed.1000316' },
      { label: 'PLOS ONE (Soledat, 35 estudis)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5754055/' },
      {
        label: 'Harvard Gazette (Estudi Harvard)',
        url: 'https://news.harvard.edu/gazette/story/2017/04/over-nearly-80-years-harvard-study-has-been-showing-how-to-live-a-healthy-and-happy-life/',
      },
    ],
    microHabits: [
      {
        id: 'vincles-missatge',
        factorId: 'vincles_suport',
        title: 'Enviar un missatge breu o nota de veu a algú important preguntant com està',
        cue: '2 minuts durant una pausa',
      },
      {
        id: 'vincles-trucada',
        factorId: 'vincles_suport',
        title: 'Fer una trucada curta de 10 minuts a una amistat o familiar',
        cue: 'Mentre camines o a la tarda',
      },
      {
        id: 'vincles-trobada',
        factorId: 'vincles_suport',
        title: 'Proposar un cafè o passeig curt aquesta setmana amb algú de confiança',
        cue: 'Concretar dia i hora avui',
      },
      {
        id: 'vincles-escolta',
        factorId: 'vincles_suport',
        title: 'Escoltar algú proper 5 minuts amb atenció plena, sense mirar el mòbil',
        cue: 'En arribar a casa o trobar-vos',
      },
    ],
  },
  {
    id: 'interaccions_apats',
    pillarId: 'relacions',
    name: 'Interaccions quotidianes i àpats compartits',
    shortName: 'Àpats i tracte',
    evidencePriorityRank: 8,
    questionPrompt: 'Amb quina freqüència comparteixes àpats, converses quotidianes o petits gestos de confiança?',
    lowAnchor: 'Gairebé sempre menjo i passo el dia aïllat/da',
    highAnchor: 'Comparteixo àpats i moments rutinaris sovint',
    evidenceSummary:
      'L’Informe Mundial de la Felicitat 2025 troba que compartir àpats està fortament associat al benestar a totes les regions del món i que percebre benevolència en els altres prediu el benestar (les carteres perdudes es retornen prop del doble del que la gent espera). Les interaccions rutinàries importen tant com les grans amistats.',
    effectSizeLabel: 'Associació consistent a escala global (WHR 2025)',
    causalSupport: 'Enquestes internacionals i estudis observacionals',
    strength: 'alta',
    strengthLabel: 'Solidesa alta',
    caveats:
      'El 2023, un 19% dels joves adults del món van declarar no tenir ningú amb qui comptar (+39% respecte al 2006). La confiança social també depèn del context comunitari i institucional.',
    citations: [
      {
        label: 'University of Oxford (World Happiness Report 2025)',
        url: 'https://www.ox.ac.uk/news/2025-03-20-world-happiness-report-2025-shows-people-are-much-kinder-we-expect',
      },
      {
        label: 'Psychological Bulletin (Confiança)',
        url: 'https://doi.apa.org/doi/10.1037/bul0000480',
      },
    ],
    microHabits: [
      {
        id: 'interaccions-apat',
        factorId: 'interaccions_apats',
        title: 'Compartir almenys un àpat o cafè amb algú (casa, feina o amistats)',
        cue: 'Sense pantalles sobre la taula',
      },
      {
        id: 'interaccions-vei',
        factorId: 'interaccions_apats',
        title: 'Saludar amb calma o intercanviar dues frases amb un veí o comerciant',
        cue: 'En sortir o fer encàrrecs',
      },
      {
        id: 'interaccions-gest',
        factorId: 'interaccions_apats',
        title: 'Fer un petit gest amable o d’ajuda quotidiana a algú del teu entorn',
        cue: 'Un detall senzill i realista',
      },
      {
        id: 'interaccions-descans',
        factorId: 'interaccions_apats',
        title: 'Aprofitar una pausa per conversar cara a cara en lloc de mirar el telèfon',
        cue: '5 minuts a mig matí o tarda',
      },
    ],
  },
  {
    id: 'son_reparador',
    pillarId: 'salut',
    name: 'Son reparador (7–8 hores)',
    shortName: 'Son (7–8 h)',
    evidencePriorityRank: 7,
    questionPrompt: 'Com valores la durada i la qualitat del teu descans nocturn habitual?',
    lowAnchor: 'Dormo poc o molt irregularment',
    highAnchor: 'Acostumo a descansar 7–8 hores reparadores',
    evidenceSummary:
      'Una metaanàlisi de 16 estudis i 1.382.999 participants troba que, respecte a una referència de 7 a 8 hores, la son curta s’associa amb un 12% més de risc de mortalitat (RR = 1,12). Els estudis longitudinals mostren una relació recíproca entre son, salut mental i benestar positiu.',
    effectSizeLabel: 'RR = 1,12 en son curta (ref. 7–8 h)',
    causalSupport: 'Cohorts prospectives i estudis longitudinals',
    strength: 'alta',
    strengthLabel: 'Solidesa alta',
    caveats:
      'La relació té forma de U: la son llarga també mostra RR = 1,30, però sol interpretar-se com un marcador de malaltia subjacent més que com una causa directa. Si tens insomni persistent, consulta un professional.',
    citations: [
      { label: 'Sleep (16 estudis, 1,38 M participants)', url: 'https://academic.oup.com/sleep/article-lookup/doi/10.1093/sleep/33.5.585' },
      {
        label: 'Int. J. Clinical & Health Psychology (Relació recíproca)',
        url: 'https://linkinghub.elsevier.com/retrieve/pii/S1697260023000601',
      },
    ],
    microHabits: [
      {
        id: 'son-alarma',
        factorId: 'son_reparador',
        title: 'Posar un recordatori suau 30 minuts abans de l’hora objectiu d’anar a dormir',
        cue: 'Per protegir les 7–8 hores',
      },
      {
        id: 'son-pantalles',
        factorId: 'son_reparador',
        title: 'Deixar les pantalles fora del llit o en silenci 20 minuts abans de dormir',
        cue: 'Carregar el mòbil lluny del coixí',
      },
      {
        id: 'son-horari',
        factorId: 'son_reparador',
        title: 'Mantenir una hora d’aixecar-te similar durant la setmana',
        cue: 'Regularitat sense rigidesa excessiva',
      },
      {
        id: 'son-transicio',
        factorId: 'son_reparador',
        title: 'Fer 5 minuts de lectura tranquil·la o llum tènue abans d’apagar',
        cue: 'Senyal clar de final del dia',
      },
    ],
  },
  {
    id: 'activitat_fisica',
    pillarId: 'salut',
    name: 'Activitat física regular',
    shortName: 'Activitat física',
    evidencePriorityRank: 6,
    questionPrompt: 'Et mous amb regularitat durant la setmana d’una manera que et fa sentir actiu/va?',
    lowAnchor: 'Gairebé no faig moviment físic',
    highAnchor: 'Em moc regularment i em sento actiu/va',
    evidenceSummary:
      'La metaanàlisi més rigorosa en persones sanes troba un efecte positiu sobre el benestar subjectiu de d = 0,360 (IC 95% 0,301–0,420), independent del nivell de forma física previ. L’efecte és més fort sobre l’afecte positiu que sobre la satisfacció cognitiva, i no apareix sobre l’afecte negatiu.',
    effectSizeLabel: 'd = 0,360 en benestar subjectiu',
    causalSupport: 'Estudis experimentals, quasiexperimentals i correlacionals (causació ben establerta)',
    strength: 'alta',
    strengthLabel: 'Solidesa alta',
    caveats:
      'En activitat de lleure les correlacions són més modestes (r = 0,21 afecte positiu; r = 0,12 satisfacció amb la vida): moure’s millora l’humor, tot i que no garanteix per si sol una vida molt més feliç.',
    citations: [
      {
        label: 'Health Psychology Review (Metaanàlisi)',
        url: 'https://www.tandfonline.com/doi/full/10.1080/17437199.2020.1760728',
      },
      {
        label: 'Journal of Positive Psychology (Lleure)',
        url: 'https://www.tandfonline.com/doi/full/10.1080/17439760.2017.1374436',
      },
    ],
    microHabits: [
      {
        id: 'fisica-caminar',
        factorId: 'activitat_fisica',
        title: 'Caminar 15–20 minuts a pas lleuger durant el dia',
        cue: 'Al matí, després de dinar o en plegar',
      },
      {
        id: 'fisica-escales',
        factorId: 'activitat_fisica',
        title: 'Pujar escales o baixar una parada abans en un trajecte habitual',
        cue: 'Integrat en la rutina diària',
      },
      {
        id: 'fisica-estiraments',
        factorId: 'activitat_fisica',
        title: 'Fer 10 minuts d’estiraments o mobilitat suau a casa',
        cue: 'Sense equipament necessari',
      },
      {
        id: 'fisica-lleure',
        factorId: 'activitat_fisica',
        title: 'Practicar una activitat de moviment que et vingui de gust (bici, ball, nedar)',
        cue: 'Prioritzar el plaer, no la perfecció',
      },
    ],
  },
  {
    id: 'alimentacio_mediterrania',
    pillarId: 'salut',
    name: 'Alimentació d’estil mediterrani',
    shortName: 'Alimentació',
    evidencePriorityRank: 5,
    questionPrompt: 'En el teu dia a dia, fins a quin punt la teva alimentació s’apropa a un patró fresc i mediterrani?',
    lowAnchor: 'Molt irregular o basada en ultraprocessats',
    highAnchor: 'Base habitual de verdura, fruita, llegums i oli d’oliva',
    evidenceSummary:
      'Una metaanàlisi de cinc assajos controlats aleatoritzats (1.507 participants) va trobar que les intervencions basades en la dieta mediterrània redueixen els símptomes depressius (SMD = −0,53; IC 95% −0,90 a −0,16). És coherent amb mecanismes d’inflamació, microbiota i factors neurotròfics.',
    effectSizeLabel: 'SMD = −0,53 en símptomes depressius',
    causalSupport: '5 assajos controlats aleatoritzats (evidència experimental preliminar)',
    strength: 'mitjana',
    strengthLabel: 'Solidesa mitjana',
    caveats:
      'Cal prudència: cinc assajos són pocs, molts tenen mostres petites en poblacions específiques i l’interval de confiança és ample. Serveix com a hàbit de suport raonable, no com a tractament únic.',
    citations: [
      {
        label: 'Nutrition Reviews (5 RCT, 1.507 participants)',
        url: 'https://academic.oup.com/nutritionreviews/article/83/1/29/7536069',
      },
    ],
    microHabits: [
      {
        id: 'dieta-verdura',
        factorId: 'alimentacio_mediterrania',
        title: 'Afegir una ració de verdura o fruita fresca a l’àpat principal',
        cue: 'Sense complicacions culinàries',
      },
      {
        id: 'dieta-base',
        factorId: 'alimentacio_mediterrania',
        title: 'Prioritzar oli d’oliva verge, llegums o fruita seca natural avui',
        cue: 'Tenir-ho visible a la cuina',
      },
      {
        id: 'dieta-berenar',
        factorId: 'alimentacio_mediterrania',
        title: 'Canviar un refrigeri ultraprocessat per fruita fresca o un grapat de nous/ametlles',
        cue: 'Preparar-ho al matí',
      },
      {
        id: 'dieta-plat',
        factorId: 'alimentacio_mediterrania',
        title: 'Preparar un plat senzill d’estil mediterrani (llegum, verdura, cereal integral o peix)',
        cue: 'Una decisió fàcil al dinar o sopar',
      },
    ],
  },
  {
    id: 'gratitud_psicologia',
    pillarId: 'ment',
    name: 'Gratitud i pràctiques psicològiques positives',
    shortName: 'Gratitud i ment',
    evidencePriorityRank: 4,
    questionPrompt: 'Et reserves petits moments per notar allò que va bé o practicar recursos de cura emocional?',
    lowAnchor: 'Gairebé mai m’aturo a observar el que agraeixo',
    highAnchor: 'Tinc petits hàbits d’atenció i agraïment',
    evidenceSummary:
      'Una metaanàlisi preregistrada de 145 estudis (24.804 participants, 28 països) troba que la gratitud produeix increments petits però consistents del benestar (g = 0,19; IC 95% 0,15–0,22), majors en emocions positives i combinant pràctiques. Les intervencions de psicologia positiva en conjunt mostren SMD = 0,34 en benestar subjectiu i 0,20 en benestar psicològic.',
    effectSizeLabel: 'g = 0,19 gratitud · SMD = 0,34 psicologia positiva',
    causalSupport: 'Assajos controlats aleatoritzats i metaanàlisi preregistrada',
    strength: 'alta',
    strengthLabel: 'Solidesa alta (efecte modest)',
    caveats:
      'Funcionen, però no són cap solució màgica: l’efecte és modest i varia significativament entre països. Ajuden a contrarestar l’adaptació hedònica, però no substitueixen millores en condicions de vida o suport clínic.',
    citations: [
      { label: 'PNAS (Gratitud, 145 estudis)', url: 'https://pnas.org/doi/10.1073/pnas.2425193122' },
      {
        label: 'BMC Public Health (Psicologia positiva, 39 estudis)',
        url: 'https://bmcpublichealth.biomedcentral.com/articles/10.1186/1471-2458-13-119',
      },
      {
        label: 'Psychological Bulletin (Adaptació hedònica)',
        url: 'https://doi.apa.org/doi/10.1037/a0025948',
      },
    ],
    microHabits: [
      {
        id: 'gratitud-nota',
        factorId: 'gratitud_psicologia',
        title: 'Anotar al final del dia 1 o 2 coses concretes que hagis valorat avui',
        cue: '1 minut al registre diari',
      },
      {
        id: 'gratitud-expressar',
        factorId: 'gratitud_psicologia',
        title: 'Agrair explícitament un gest concret a algú del teu entorn',
        cue: 'En persona o per missatge',
      },
      {
        id: 'gratitud-assaborir',
        factorId: 'gratitud_psicologia',
        title: 'Aturar-te 2 minuts a assaborir un moment senzill del dia (un cafè, el sol, una música)',
        cue: 'Contrarestar el pilot automàtic',
      },
      {
        id: 'gratitud-emocio',
        factorId: 'gratitud_psicologia',
        title: 'Posar nom en una frase a com et sents avui sense jutjar-ho',
        cue: 'Acceptació realista, sense forçar positivisme',
      },
    ],
  },
  {
    id: 'sentit_aprenentatge',
    pillarId: 'ment',
    name: 'Sentit, propòsit i aprenentatge',
    shortName: 'Sentit i propòsit',
    evidencePriorityRank: 3,
    questionPrompt: 'Sents que dediques temps a activitats amb sentit, aprenentatge o valors que t’importen?',
    lowAnchor: 'Passo els dies en inèrcia, sense propòsit clar',
    highAnchor: 'Tinc activitats i aprenentatges que donen sentit',
    evidenceSummary:
      'El sentit de la vida (benestar eudaimònic: sentir que la vida val la pena) s’associa consistentment al funcionament positiu, fins i tot en etapes exigents. Una metaanàlisi de 59 estudis mostra també un efecte significatiu del nivell educatiu i un paper més feble però significatiu de l’aprenentatge al llarg de la vida.',
    effectSizeLabel: 'Consistent en benestar eudaimònic · 59 estudis educació',
    causalSupport: 'Metaanàlisis observacionals i longitudinals',
    strength: 'mitjana',
    strengthLabel: 'Solidesa mitjana',
    caveats:
      'L’educació actua sobretot indirectament (feina, renda, salut i habilitats d’afrontament). La pràctica espiritual o comunitària mostra una associació petita (r = 0,08 en 48 estudis longitudinals), difícil de separar del suport comunitari.',
    citations: [
      {
        label: 'British Journal of Guidance & Counselling (Sentit)',
        url: 'https://www.tandfonline.com/doi/full/10.1080/03069885.2026.2663155',
      },
      {
        label: 'Frontiers in Psychology (Educació, 59 estudis)',
        url: 'https://www.frontiersin.org/articles/10.3389/fpsyg.2025.1651896/full',
      },
      {
        label: 'Int. J. Psychology of Religion (48 estudis)',
        url: 'https://www.tandfonline.com/doi/full/10.1080/10508619.2020.1729570',
      },
    ],
    microHabits: [
      {
        id: 'sentit-projecte',
        factorId: 'sentit_aprenentatge',
        title: 'Dedicar 15 minuts a una activitat o projecte que per a tu val la pena',
        cue: 'Bloquejar una petita franja avui',
      },
      {
        id: 'sentit-aprendre',
        factorId: 'sentit_aprenentatge',
        title: 'Aprendre alguna cosa nova aquesta setmana (una lectura, ofici o habilitat)',
        cue: 'Curiositat sense pressió de rendiment',
      },
      {
        id: 'sentit-valor',
        factorId: 'sentit_aprenentatge',
        title: 'Escollir una acció petita alineada amb un valor personal (cura, ajuda, creativitat)',
        cue: 'Al matí o abans de començar la tarda',
      },
      {
        id: 'sentit-comunitat',
        factorId: 'sentit_aprenentatge',
        title: 'Participar en un espai comunitari, cultural, associatiu o espiritual que et ressoni',
        cue: 'Connectar propòsit i pertinença',
      },
    ],
  },
  {
    id: 'natura_espais_verds',
    pillarId: 'entorn',
    name: 'Contacte amb la natura i espais verds',
    shortName: 'Natura i verd',
    evidencePriorityRank: 2,
    questionPrompt: 'Passes estones a l’aire lliure en parcs, zones arbrades o entorns naturals durant la setmana?',
    lowAnchor: 'Gairebé no tinc contacte amb espais verds',
    highAnchor: 'Arribo sovint a ~2 hores setmanals de natura',
    evidenceSummary:
      'Una revisió de 143 estudis associa l’exposició a espais verds amb cortisol salival més baix (−0,05), menor freqüència cardíaca (−2,57 bpm), pressió diastòlica més baixa (−1,97 mmHg) i menor risc de mortalitat (0,69). Un estudi amb 19.806 adults troba més probabilitat de bona salut (OR = 1,59) i benestar alt (OR = 1,23) a partir de 120 minuts setmanals.',
    effectSizeLabel: 'OR = 1,59 bona salut (≥ 120 min/setmana) · OR = 1,23 benestar',
    causalSupport: 'Observacional i quasiexperimental (direcció consistent, heterogeneïtat)',
    strength: 'mitjana',
    strengthLabel: 'Solidesa mitjana',
    caveats:
      'Els propis autors adverteixen de qualitat desigual en molts estudis primaris i que el llindar de 120 minuts setmanals és observacional (rendiments decreixents cap a 200–300 minuts). L’accés al verd i l’aire net també depèn de l’entorn urbà.',
    citations: [
      {
        label: 'Environmental Research (143 estudis)',
        url: 'https://www.sciencedirect.com/science/article/pii/S0013935118303323',
      },
      {
        label: 'Scientific Reports (120 min/setmana, 19.806 adults)',
        url: 'https://www.nature.com/articles/s41598-019-44097-3',
      },
    ],
    microHabits: [
      {
        id: 'natura-parc',
        factorId: 'natura_espais_verds',
        title: 'Passar 15–20 minuts en un parc, jardí o carrer arbrat',
        cue: 'Suma cap a les ~2 hores setmanals',
      },
      {
        id: 'natura-ruta',
        factorId: 'natura_espais_verds',
        title: 'Triar un recorregut a peu amb més arbres i menys trànsit',
        cue: 'En un desplaçament quotidià',
      },
      {
        id: 'natura-pausa',
        factorId: 'natura_espais_verds',
        title: 'Fer una pausa breu o prendre el cafè a l’aire lliure mirant cel o vegetació',
        cue: '5–10 minuts sense pantalla',
      },
      {
        id: 'natura-sortida',
        factorId: 'natura_espais_verds',
        title: 'Planificar una estona setmanal en un parc gran, bosc, riu o platja propera',
        cue: 'També es pot combinar amb caminar o companyia',
      },
    ],
  },
  {
    id: 'us_conscient_xarxes',
    pillarId: 'entorn',
    name: 'Ús conscient de les xarxes socials',
    shortName: 'Xarxes socials',
    evidencePriorityRank: 1,
    questionPrompt: 'Sents que controles el temps i el tipus d’ús que fas de les xarxes socials (connexió vs. consum passiu)?',
    lowAnchor: 'Faig molt scroll passiu i em deixa pitjor',
    highAnchor: 'Ús moderat, intencionat i orientat a connectar',
    evidenceSummary:
      'Una metaanàlisi de 143 estudis a JAMA Pediatrics troba una associació petita entre el temps a les xarxes i símptomes internalitzants (r = 0,12–0,14). L’Informe Mundial de la Felicitat 2026 indica que l’associació negativa apareix en plataformes de contingut algorítmic, però no en les dissenyades per facilitar connexions socials, i que menys d’1 h/dia s’associa al benestar més alt en joves.',
    effectSizeLabel: 'r = 0,12–0,14 amb símptomes internalitzants',
    causalSupport: 'Correlacional, longitudinal i experiments naturals (efecte mitjà petit; debat obert)',
    strength: 'mitjana',
    strengthLabel: 'Solidesa mitjana',
    caveats:
      'L’efecte mitjà és petit, però pot ser substancial en casos d’ús intensiu o problemàtic (la mitjana adolescent s’estima en 2,5 h/dia). L’evidència no dona suport al pànic moral sinó a un ús conscient i focalitzat.',
    citations: [
      {
        label: 'JAMA Pediatrics (143 estudis)',
        url: 'https://jamanetwork.com/journals/jamapediatrics/fullarticle/2819781',
      },
      {
        label: 'World Happiness Report 2026',
        url: 'https://www.worldhappiness.report/news/world-happiness-report-2026-complex-global-picture-of-social-media-and-happiness/',
      },
    ],
    microHabits: [
      {
        id: 'xarxes-limit',
        factorId: 'us_conscient_xarxes',
        title: 'Posar un límit diari o pausa nocturna a les apps de contingut algorítmic',
        cue: 'Reduir el consum passiu automàtic',
      },
      {
        id: 'xarxes-connexio',
        factorId: 'us_conscient_xarxes',
        title: 'Obrir el mòbil per escriure a una persona real abans de mirar cap feed',
        cue: 'Prioritzar connexió directa',
      },
      {
        id: 'xarxes-apats',
        factorId: 'us_conscient_xarxes',
        title: 'Deixar el mòbil fora de la vista durant els àpats',
        cue: 'Guardar-lo en una altra habitació o butxaca',
      },
      {
        id: 'xarxes-notificacions',
        factorId: 'us_conscient_xarxes',
        title: 'Silenciar notificacions no essencials de xarxes socials',
        cue: 'Recuperar atenció sense prohibicions rígides',
      },
    ],
  },
];

export const CONTEXT_EVIDENCE_CARDS: ContextEvidenceCard[] = [
  {
    id: 'estructurals',
    title: 'Determinants estructurals: no tot depèn de la voluntat individual',
    subtitle: 'Feina, renda, habitatge, desigualtat i discriminació',
    summary:
      'L’OMS situa pobresa, desigualtat, crisis econòmiques, habitatge, discriminació i deprivació ambiental com a determinants de primer ordre de la salut mental. L’atur té un dels efectes negatius més grans i persistents de tota la literatura (d ≈ −0,44 a −0,52), amb una relació recíproca amb el benestar.',
    keyData:
      'Atur: d = −0,44 a −0,52 (46 mostres longitudinals) · Renda: efecte gran per sota de la suficiència, lineal-logarítmic en la mitjana, amb aplanament en el 20% menys feliç (~100.000 USD).',
    citations: [
      {
        label: 'OMS (Determinants salut mental)',
        url: 'https://www.who.int/news-room/fact-sheets/detail/mental-health-strengthening-our-response',
      },
      {
        label: 'EJWOP (Atur, 29 estudis longitudinals)',
        url: 'https://www.tandfonline.com/doi/full/10.1080/1359432X.2022.2106855',
      },
      {
        label: 'PNAS (Renda i benestar)',
        url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10013834/',
      },
      {
        label: 'Psychological Bulletin (Discriminació)',
        url: 'https://doi.apa.org/doi/10.1037/a0016059',
      },
    ],
  },
  {
    id: 'genetica-personalitat',
    title: 'Genètica i personalitat: una base real, però no un destí',
    subtitle: 'Variància poblacional ≠ marge individual de canvi',
    summary:
      'Els estudis de bessons estimen una heretabilitat mitjana del benestar subjectiu entre 0,36 i 0,40, però els factors ambientals tenen un pes més gran. Llegir-ho com «un 40% és fix i inamovible» és incorrecte: la variància genètica poblacional i la plasticitat individual no són el mateix. En personalitat, el neuroticisme i l’extraversió modulen com responem als esdeveniments.',
    keyData: 'Heretabilitat del benestar: 0,36–0,40 · 137 constructes de personalitat revisats.',
    citations: [
      {
        label: 'Nature Human Behaviour (Heretabilitat)',
        url: 'https://www.nature.com/articles/s41562-018-0494-1',
      },
      {
        label: 'Psychological Bulletin (Personalitat)',
        url: 'https://europepmc.org/article/MED/9747186',
      },
    ],
  },
  {
    id: 'dos-benestars',
    title: 'Sentir-se bé vs. sentir que la vida val la pena',
    subtitle: 'Benestar hedònic (subjectiu) i benestar eudaimònic (psicològic)',
    summary:
      'La recerca distingeix el benestar hedònic (satisfacció amb la vida, afecte positiu i absència d’afecte negatiu) del benestar eudaimònic (sentit, autonomia, relacions positives, competència). Correlacionen, però no són el mateix i les intervencions no els afecten igual.',
    keyData:
      'Psicologia positiva: SMD = 0,34 en benestar subjectiu vs. SMD = 0,20 en benestar psicològic · Marc OCDE: 11 dimensions més enllà del PIB.',
    citations: [
      {
        label: 'BMC Public Health',
        url: 'https://bmcpublichealth.biomedcentral.com/articles/10.1186/1471-2458-13-119',
      },
      {
        label: 'OCDE (Measuring Well-being)',
        url: 'https://www.oecd.org/en/topics/measuring-well-being-and-progress.html',
      },
    ],
  },
  {
    id: 'limits-metodologics',
    title: 'Com llegir aquesta evidència amb rigor',
    subtitle: 'Correlació, mesura autoinformada i límits de generalització',
    summary:
      'Gran part de la literatura és correlacional i es basa en dades autoinformades, sensibles a l’estat d’ànim del moment i a biaixos culturals. Hi ha heterogeneïtat entre estudis, biaix de publicació i predomini de mostres WEIRD (països occidentals i rics). Les xifres són estimacions poblacionals, mai diagnòstics individuals.',
    keyData:
      'No hi ha cap solució màgica ni única: el benestar és multicausal i millora amb canvis acumulatius i realistes.',
    citations: [
      {
        label: 'IJERPH (Revisió de 155 estudis)',
        url: 'https://www.mdpi.com/1660-4601/20/4/3306',
      },
      {
        label: 'Environmental Health Perspectives (Contaminació)',
        url: 'https://pubs.acs.org/evhpaz/article/127/12/126002/5242003/Air-Pollution-Particulate-Matter-Exposure-and',
      },
    ],
  },
];

export const MAGNITUDE_COMPARISON_TABLE: MagnitudeComparisonRow[] = [
  {
    factor: 'Relacions socials',
    effect: 'OR 1,50 supervivència (148 estudis, 308.849 persones)',
    direction: 'Més relacions, més supervivència',
    strength: 'Molt alta (metaanàlisi gran, consistent)',
    citationLabel: 'PLOS Medicine',
    citationUrl: 'https://dx.plos.org/10.1371/journal.pmed.1000316',
  },
  {
    factor: 'Soledat',
    effect: 'HR 1,22 mortalitat (35 estudis, 77.220 persones)',
    direction: 'Més soledat, més risc',
    strength: 'Alta',
    citationLabel: 'PLOS ONE',
    citationUrl: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5754055/',
  },
  {
    factor: 'Atur',
    effect: 'd ≈ −0,44 a −0,52 en benestar i salut mental',
    direction: 'Atur, pitjor benestar',
    strength: 'Alta (longitudinal)',
    citationLabel: 'EJWOP',
    citationUrl: 'https://www.tandfonline.com/doi/full/10.1080/1359432X.2022.2106855',
  },
  {
    factor: 'Activitat física',
    effect: 'd = 0,36 en benestar subjectiu',
    direction: 'Més activitat, més benestar',
    strength: 'Alta (experimental)',
    citationLabel: 'Health Psychology Review',
    citationUrl: 'https://www.tandfonline.com/doi/full/10.1080/17437199.2020.1760728',
  },
  {
    factor: 'Dieta mediterrània',
    effect: 'SMD = −0,53 en símptomes depressius',
    direction: 'Més adherència, menys símptomes',
    strength: 'Mitjana (5 RCT, mostres petites)',
    citationLabel: 'Nutrition Reviews',
    citationUrl: 'https://academic.oup.com/nutritionreviews/article/83/1/29/7536069',
  },
  {
    factor: 'Psicologia positiva',
    effect: 'SMD = 0,34 en benestar subjectiu (39 estudis)',
    direction: 'Més intervenció, més benestar',
    strength: 'Mitjana-alta',
    citationLabel: 'BMC Public Health',
    citationUrl: 'https://bmcpublichealth.biomedcentral.com/articles/10.1186/1471-2458-13-119',
  },
  {
    factor: 'Gratitud',
    effect: 'g = 0,19 (145 estudis, 28 països)',
    direction: 'Més pràctica, més benestar',
    strength: 'Alta (preregistrat)',
    citationLabel: 'PNAS',
    citationUrl: 'https://pnas.org/doi/10.1073/pnas.2425193122',
  },
  {
    factor: 'Son curta',
    effect: 'RR 1,12 mortalitat (ref. 7–8 h)',
    direction: 'Menys son, més risc',
    strength: 'Alta (cohorts)',
    citationLabel: 'Sleep',
    citationUrl: 'https://academic.oup.com/sleep/article-lookup/doi/10.1093/sleep/33.5.585',
  },
  {
    factor: 'Espais verds',
    effect: 'Risc de mortalitat 0,69 (143 estudis)',
    direction: 'Més verd, menys risc',
    strength: 'Mitjana (qualitat desigual)',
    citationLabel: 'Environmental Research',
    citationUrl: 'https://www.sciencedirect.com/science/article/pii/S0013935118303323',
  },
  {
    factor: 'Contacte amb la natura',
    effect: 'OR 1,59 bona salut a partir de 120 min/setmana',
    direction: 'Més natura, millor salut',
    strength: 'Mitjana (observacional)',
    citationLabel: 'Scientific Reports',
    citationUrl: 'https://www.nature.com/articles/s41598-019-44097-3',
  },
  {
    factor: 'Xarxes socials',
    effect: 'r = 0,12–0,14 amb símptomes internalitzants',
    direction: 'Més ús algorítmic, més símptomes',
    strength: 'Mitjana (correlacional, efecte petit)',
    citationLabel: 'JAMA Pediatrics',
    citationUrl: 'https://jamanetwork.com/journals/jamapediatrics/fullarticle/2819781',
  },
  {
    factor: 'Religiositat / espiritualitat',
    effect: 'r = 0,08 amb salut mental (48 estudis)',
    direction: 'Més pràctica/comunitat, millor salut mental',
    strength: 'Mitjana (longitudinal, efecte petit)',
    citationLabel: 'IJPR',
    citationUrl: 'https://www.tandfonline.com/doi/full/10.1080/10508619.2020.1729570',
  },
  {
    factor: 'Heretabilitat del benestar',
    effect: '0,36–0,40',
    direction: 'Component genètic (no determinant)',
    strength: 'Alta (estudis de bessons)',
    citationLabel: 'Nature Human Behaviour',
    citationUrl: 'https://www.nature.com/articles/s41562-018-0494-1',
  },
];

export const FACTORS_BY_ID: Record<FactorId, WellbeingFactor> = WELLBEING_FACTORS.reduce(
  (acc, factor) => {
    acc[factor.id] = factor;
    return acc;
  },
  {} as Record<FactorId, WellbeingFactor>
);

export const PILLARS_BY_ID: Record<PillarId, WellbeingPillar> = WELLBEING_PILLARS.reduce(
  (acc, pillar) => {
    acc[pillar.id] = pillar;
    return acc;
  },
  {} as Record<PillarId, WellbeingPillar>
);

export const MAX_ACTIVE_HABITS = 3;
