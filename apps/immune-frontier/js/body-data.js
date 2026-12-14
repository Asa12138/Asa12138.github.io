(function () {
  'use strict';

  // Hierarchical Body Regions (Image 3: Click region -> zoom into detailed sub-organs!)
  var regions = {
    chest: {
      id: 'chest',
      name: '胸腔防区',
      short: '胸部',
      x: 390,
      y: 185,
      r: 72,
      color: '#73d2de',
      organs: ['lung', 'trachea', 'heart'],
      desc: '包含肺泡气道、气管纤毛带与心脏心肌，呼吸与循环的核心枢纽。'
    },
    abdomen: {
      id: 'abdomen',
      name: '腹腔与造血防区',
      short: '腹部',
      x: 390,
      y: 332,
      r: 78,
      color: '#95d5b2',
      organs: ['stomach', 'liver', 'gut', 'kidney', 'marrow'],
      desc: '包含胃部酸蚀防线、肝窦细胞阵、肾小管、肠道绒毛与骨髓免疫兵工厂。'
    },
    periphery: {
      id: 'periphery',
      name: '体表、肌肉与循环干道',
      short: '体表与四肢',
      x: 215,
      y: 268,
      r: 68,
      color: '#ff9b71',
      organs: ['skin', 'muscle', 'vessel'],
      desc: '包含表皮真皮防线、骨骼肌纤维束与主干动脉/淋巴通道，外伤首当其冲。'
    }
  };

  // Detailed Organs (full-body coords x,y + zoomed region coords zx,zy on 780x560 canvas)
  var organs = {
    marrow: {
      id: 'marrow', region: 'abdomen',
      name: '骨髓与胸腺兵工厂', short: '骨髓枢纽',
      role: '双产线基地 · 招募与扩容',
      x: 390, y: 312, zx: 390, zy: 445,
      color: '#ffd166', hq: true, terrain: 'vessel',
      baseCap: 6, maxCap: 10,
      cellName: '造血干细胞群',
      buff: '双产线免疫兵工厂：消耗经验点招募/升阶免疫细胞，也可扩容各器官驻防上限。',
      debuff: '不直接刷新外伤，但其他器官失控扩散时会威胁全身免疫。',
      neighbors: ['heart', 'liver', 'gut', 'vessel', 'muscle']
    },
    skin: {
      id: 'skin', region: 'periphery',
      name: '皮肤表皮与真皮层', short: '皮肤表皮',
      role: '外伤前线 · 细胞障碍阵 / 外流破口',
      x: 192, y: 245, zx: 210, zy: 230,
      color: '#ff9b71', terrain: 'skin',
      baseCap: 4, maxCap: 8,
      cellName: '真皮与表皮细胞',
      buff: '正面：交错排布的皮肤细胞留有宽敞机动空隙，金色纤维网减速大型病菌；创口修复分 25%/50%/75% 三档衰减外流。',
      debuff: '负面：外伤血液向表皮外流（仅拉动友军不拉病原体）；作为障碍的皮肤细胞被感染爆裂后会消失！',
      neighbors: ['muscle', 'vessel']
    },
    muscle: {
      id: 'muscle', region: 'periphery',
      name: '骨骼肌纤维区', short: '骨骼肌',
      role: '梭形肌细胞障碍 · 绕行卡位',
      x: 568, y: 392, zx: 560, zy: 335,
      color: '#e86f7c', terrain: 'muscle',
      baseCap: 4, maxCap: 8,
      cellName: '横纹肌纤维细胞',
      buff: '正面：斜排梭形肌细胞可卡住冲刺菌与首领，掩护浆细胞超远程输出。',
      debuff: '负面：肌细胞密集阻挡通行，且被感染爆裂后掩体会瓦解并爆出病菌。',
      neighbors: ['skin', 'vessel', 'gut']
    },
    vessel: {
      id: 'vessel', region: 'periphery',
      name: '主动脉与淋巴干道', short: '主动脉/淋巴',
      role: '全流体高速通道 · 跨器官传送',
      x: 246, y: 342, zx: 385, zy: 410,
      color: '#ef476f', terrain: 'vessel',
      baseCap: 5, maxCap: 9,
      cellName: '血管内皮细胞',
      buff: '正面：顺流漂浮加速（+45%）与顺流撞击增伤（+30%），连通各大器官与淋巴节点。',
      debuff: '负面：逆流阻力明显（-35%）；交战区一旦覆盖血管将加速向其他器官扩散。',
      neighbors: ['skin', 'muscle', 'heart', 'liver', 'gut']
    },
    lung: {
      id: 'lung', region: 'chest',
      name: '肺泡气道前线', short: '肺泡',
      role: '囊腔地形 · 周期呼吸潮',
      x: 336, y: 175, zx: 235, zy: 255,
      color: '#73d2de', terrain: 'lung',
      baseCap: 4, maxCap: 8,
      cellName: '肺泡上皮细胞',
      buff: '正面：贴近肺泡上皮细胞团可躲避周期呼吸气流，顺风快速清剿。',
      debuff: '负面：周期吸气/呼气风场干扰走位，肺泡细胞易被病毒侵染潜伏爆裂。',
      neighbors: ['trachea', 'heart']
    },
    trachea: {
      id: 'trachea', region: 'chest',
      name: '气管纤毛通道', short: '气管',
      role: '狭长风道 · 纤毛向上推进',
      x: 392, y: 128, zx: 405, zy: 165,
      color: '#90e0ef', terrain: 'trachea',
      baseCap: 4, maxCap: 8,
      cellName: '纤毛柱状上皮细胞',
      buff: '正面：管壁纤毛带辅助友军向上机动，血管与气管表面之间分布缓冲上皮细胞阵。',
      debuff: '负面：病原体可穿过纤毛带并感染血管与气管间的细胞缓冲带（模拟气管炎），须严防连环爆裂。',
      neighbors: ['lung', 'heart']
    },
    heart: {
      id: 'heart', region: 'chest',
      name: '心脏与心肌防线', short: '心脏心肌',
      role: '高压搏动血流 · 核心泵站',
      x: 438, y: 194, zx: 545, zy: 315,
      color: '#ff5d8f', terrain: 'heart',
      baseCap: 5, maxCap: 9,
      cellName: '心肌细胞',
      buff: '正面：强劲心跳脉冲赋予顺流爆发推进，血管增援抵达速度全场最快。',
      debuff: '负面：周期性高压血流冲击考验走位，心肌细胞受损会加剧全身循环压力。',
      neighbors: ['lung', 'trachea', 'vessel', 'liver']
    },
    stomach: {
      id: 'stomach', region: 'abdomen',
      name: '胃壁与胃酸防线', short: '胃部',
      role: '强酸腐蚀区 · 幽门螺杆菌',
      x: 332, y: 274, zx: 225, zy: 215,
      color: '#f4a261', terrain: 'stomach',
      baseCap: 4, maxCap: 8,
      cellName: '胃黏膜上皮细胞',
      buff: '正面：胃酸池持续灼烧非耐酸常规细菌（幽门螺杆菌免疫酸蚀）。',
      debuff: '负面：己方细胞长时间滞留强酸区也会略微受损，须沿胃壁黏液层穿行。',
      neighbors: ['liver', 'gut']
    },
    liver: {
      id: 'liver', region: 'abdomen',
      name: '肝脏肝窦阵列', short: '肝脏',
      role: '肝细胞纵列迷阵 · 解毒代谢',
      x: 446, y: 268, zx: 555, zy: 215,
      color: '#c97b63', terrain: 'liver',
      baseCap: 5, maxCap: 9,
      cellName: '肝实质细胞',
      buff: '正面：规则排布的肝窦通道便于远程 B/NK 细胞拉锯，肝脏代谢可缩短异常负面状态。',
      debuff: '负面：大量圆形肝细胞构成密集通道障碍，若放任病毒感染将引发连锁爆裂！',
      neighbors: ['heart', 'kidney', 'stomach', 'gut', 'vessel']
    },
    kidney: {
      id: 'kidney', region: 'abdomen', name: '肾脏与肾小管', short: '肾脏',
      role: '肾小球环阵 · 曲折滤过通路',
      x: 482, y: 327, zx: 625, zy: 343, color: '#e783a1', terrain: 'kidney',
      baseCap: 4, maxCap: 8, cellName: '肾小管上皮细胞',
      buff: '借肾小球的弧形掩体绕到敌人侧翼。',
      debuff: '肾小管附近容易形成死角，注意分裂中的癌细胞。',
      neighbors: ['liver', 'gut', 'vessel']
    },
    gut: {
      id: 'gut', region: 'abdomen',
      name: '肠道绒毛丛林', short: '肠道',
      role: '波浪绒毛 · 益生菌共生',
      x: 392, y: 378, zx: 390, zy: 325,
      color: '#95d5b2', terrain: 'gut',
      baseCap: 4, maxCap: 8,
      cellName: '肠绒毛上皮细胞',
      buff: '正面：双歧杆菌巡游撞击病菌并掉落回血球，绒毛后方适合部署浆细胞阵列。',
      debuff: '负面：波浪绒毛弯绕且含黏液减速区，肠上皮细胞易被感染并高速繁殖。',
      neighbors: ['stomach', 'liver', 'muscle', 'vessel', 'kidney']
    }
  };

  var vascularLinks = [
    ['trachea', 'lung'], ['lung', 'heart'], ['trachea', 'heart'],
    ['heart', 'vessel'], ['heart', 'liver'], ['liver', 'stomach'],
    ['liver', 'kidney'], ['kidney', 'gut'], ['liver', 'gut'], ['stomach', 'gut'], ['gut', 'marrow'],
    ['vessel', 'skin'], ['vessel', 'muscle'], ['vessel', 'gut'],
    ['skin', 'muscle'], ['muscle', 'gut'], ['marrow', 'vessel']
  ];

  // Human Body Physiological States (regular, extreme, and external substances)
  var bodyStates = {
    normal: {
      id: 'normal', name: '体征平稳', badge: '正常', tone: 'good',
      speedMult: 1, enemyReproMult: 1, aiCdMult: 1, enemyHpMult: 1,
      desc: '体温 36.8°C，免疫细胞代谢与巡逻节奏处于标准状态。'
    },
    fever: {
      id: 'fever', name: '中度发热 (38.4°C)', badge: '发热', tone: 'warm',
      speedMult: 1.15, enemyReproMult: 0.82, aiCdMult: 0.9, enemyHpMult: 1,
      desc: '体温升高抑制病原繁殖（-18%），免疫细胞移速 +15%、攻速小幅加快。'
    },
    high_fever: {
      id: 'high_fever', name: '高烧警戒 (39.8°C)', badge: '高烧', tone: 'bad',
      speedMult: 1.24, enemyReproMult: 0.72, aiCdMult: 0.85, enemyHpMult: 1, selfBurn: 1.2,
      desc: '强力抑制细菌繁殖且全员大幅提速，但过热环境会让所有免疫细胞缓慢耗损体能。'
    },
    hypothermia: {
      id: 'hypothermia', name: '体表失温 (35.2°C)', badge: '失温', tone: 'bad',
      speedMult: 0.82, enemyReproMult: 1.15, aiCdMult: 1.18, enemyHpMult: 1,
      desc: '低温导致免疫细胞移速 -18%、冷却变慢，血管舒张变缓。'
    },
    stayup: {
      id: 'stayup', name: '熬夜皮质醇偏高', badge: '熬夜', tone: 'bad',
      speedMult: 0.94, enemyReproMult: 1.28, aiCdMult: 1.22, enemyHpMult: 1.08,
      desc: '免疫应答迟钝（AI 冷却 +22%），病原体繁殖速度提升 28%。'
    },
    antibiotic: {
      id: 'antibiotic', name: '广谱抗生素生效', badge: '药物', tone: 'good',
      speedMult: 1, enemyReproMult: 0.55, aiCdMult: 1, enemyHpMult: 0.75,
      desc: '常规细菌生命 -25%、繁殖大幅受抑（耐药精英与病毒不受大幅影响）。'
    },
    adrenaline: {
      id: 'adrenaline', name: '肾上腺素飙升', badge: '兴奋', tone: 'good',
      speedMult: 1.28, enemyReproMult: 1, aiCdMult: 0.78, enemyHpMult: 1,
      desc: '心率加快、血流提速！全员移速 +28%，技能与攻击冷却缩短 22%。'
    }
  };

  // Difficulty Tiers (Low / Mid / High / Extreme)
  var difficultyTiers = {
    low: {
      id: 'low', label: '低难度', color: '#8ef0c9', rank: 1,
      enemyMult: 1.12, bCells: 1, bCellsFixed: true, spreadRate: 1.1,
      deployMode: 'auto_small', maxSquad: 3,
      desc: '少量入侵菌群。出击时仅带周边少量巨噬/中性粒细胞，区域驻防 AI 通常可自行解决（固定 1 个 B 细胞）。'
    },
    mid: {
      id: 'mid', label: '中难度', color: '#ffd166', rank: 2,
      enemyMult: 1.25, bCells: 2, bCellsFixed: true, spreadRate: 1.55,
      deployMode: 'auto_balanced', maxSquad: 5,
      desc: '中等规模感染。自动调度少量辅助细胞（B/树突）与较多战斗细胞协同迎战（固定 2 个 B 细胞）。'
    },
    high: {
      id: 'high', label: '高难度', color: '#ff6b8a', rank: 3,
      enemyMult: 1.4, bCells: 3, bCellsFixed: false, spreadRate: 2.0,
      deployMode: 'manual', maxSquad: 8,
      desc: '高危大规模爆发！出击前开放手动调兵阵容搭配（最多 8 人，基础 3 个 B 细胞，可升级上限）。'
    },
    extreme: {
      id: 'extreme', label: '超高难度', color: '#ff3b6b', rank: 4,
      enemyMult: 1.65, bCells: 4, bCellsFixed: false, spreadRate: 2.4,
      deployMode: 'manual', maxSquad: 12,
      desc: '区域健康度归零沦为感染区！开局约 1/3 细胞已被感染、多首领压境！开放 12 人调兵（基础 4 个 B 细胞，可升级上限），进驻免疫细胞全属性 +5%。'
    }
  };

  // Playable Commander Classes (Reworked per 新免疫游戏设想(2).txt + NEW Eosinophil!)
  var commanders = {
    macrophage: {
      id: 'macrophage', name: '巨噬细胞 · 指挥官', short: '巨噬指挥官',
      role: '180°前向吞噬 · 捕获抗原',
      canCaptureAntigen: true,
      attackArcDeg: 180,
      hp: 170, speed: 152, r: 19, color: '#63ebd1',
      dashName: '伪足猛扑',
      desc: '攻击范围为移动方向前方 180°。可捕获抗原，沿绿色淋巴管前往淋巴结；暗黑剧情中须小心被病原寄生！'
    },
    neutrophil: {
      id: 'neutrophil', name: '中性粒细胞 · 突击长', short: '中性粒突击长',
      role: '100°扇形猛击 · 10层储存酶',
      canCaptureAntigen: false,
      attackArcDeg: 100, maxEnzymes: 10, enzymeRegen: 0.5,
      hp: 138, speed: 184, r: 16, color: '#f1e8cb',
      dashName: 'NETs 诱捕冲刺',
      desc: '仅攻击移动前方 100° 扇形范围，拥有 10 层储存酶（每 0.5 秒恢复 1 层），爆发极快！空格/J 突进张开诱捕网。'
    },
    nk: {
      id: 'nk', name: 'NK 细胞 · 狙击手', short: 'NK 狙击手',
      role: '快速二连射 · 大招四连射',
      canCaptureAntigen: false,
      range: 255,
      hp: 126, speed: 164, r: 16, color: '#bfa8ff',
      dashName: '四连过载模式',
      desc: '普攻极速二连射（射程略缩，绝不误打未暴露的潜伏细胞）；开启大招切换四连射、加速装填并小幅增程！'
    },
    dc: {
      id: 'dc', name: '树突状细胞 · 情报官', short: '树突情报官',
      role: '大范围增益 · 二技能护卫/召援',
      canCaptureAntigen: true,
      hp: 136, speed: 156, r: 17, color: '#ffbe8d',
      dashName: '广域活体增益',
      secondSkillName: '护卫/应急召援',
      desc: '核心抗原捕获者。大招(空格/J)大幅提升大范围友军血量与攻击；二技能(Q)：身边有友军生成环绕护卫细胞，无友军则随机召唤 2 名 AI（冷却翻倍）！'
    },
    eosinophil: {
      id: 'eosinophil', name: '嗜酸性粒细胞 · 重炮手', short: '嗜酸重炮手',
      role: '无视护盾 · 大招双发160%爆破',
      canCaptureAntigen: false,
      range: 195,
      hp: 146, speed: 144, r: 18, color: '#ff8fab',
      dashName: '三发双联爆破',
      desc: '专克 Boss 与大型高甲目标！冷却较长、射程偏短但威力极强且无视护盾；大招强化下 3 次攻击：双目标齐射+60%范围爆破（直击目标共受 160% 伤害）！'
    }
  };

  // Recruitable / Deployable AI Immune Cells
  var allyUnits = {
    neutrophil: {
      id: 'neutrophil', name: '中性粒细胞', tag: '战斗 · 100°扇形 / 储存酶',
      category: 'combat', canCaptureAntigen: false,
      cost: 40, upgradeCost: 50,
      hp: 78, speed: 148, r: 13, damage: 11, range: 28, attackCd: 0.42,
      color: '#ebe4c8', visual: 'neutrophil', garrisonPower: 18,
      desc: '廉价高速先锋，带储存酶连击与残血 NETs 诱捕网。'
    },
    macrophage: {
      id: 'macrophage', name: '巨噬细胞', tag: '战斗 · 180°前向 / 捕抗原',
      category: 'combat', canCaptureAntigen: true,
      cost: 60, upgradeCost: 65,
      hp: 126, speed: 118, r: 16, damage: 14, range: 32, attackCd: 0.66,
      color: '#67ecd4', visual: 'macrophage', garrisonPower: 26,
      desc: '重装前排兼抗原搬运者；携抗原靠近绿色入口，经淋巴管前往淋巴结呈递。'
    },
    bcell: {
      id: 'bcell', name: 'B 细胞', tag: '辅助 · 接收抗原分裂浆细胞',
      category: 'support', canCaptureAntigen: false, maxClones: 2,
      cost: 55, upgradeCost: 60,
      hp: 72, speed: 116, r: 13, damage: 10, range: 520, attackCd: 0.92,
      color: '#ffd670', visual: 'bcell', garrisonPower: 22,
      desc: '淋巴结内接收抗原后分裂两次，连同母细胞最多形成 3 个浆细胞。低/中难度固定 1/2 个，高/超高难度基础可带 3/4 个（可升级上限）。'
    },
    nk: {
      id: 'nk', name: 'NK 细胞', tag: '战斗 · 快速二连射',
      category: 'combat', canCaptureAntigen: false,
      cost: 75, upgradeCost: 80,
      hp: 80, speed: 140, r: 14, damage: 12, range: 245, attackCd: 1.05,
      color: '#c2a8ff', visual: 'nk', garrisonPower: 30,
      desc: '快速二连穿孔素光束，专杀已暴露的感染细胞与高危精英（不会误打未暴露潜伏体）。'
    },
    dc: {
      id: 'dc', name: '树突状细胞', tag: '辅助 · 专职捕抗原 / 增益',
      category: 'support', canCaptureAntigen: true,
      cost: 70, upgradeCost: 80,
      hp: 86, speed: 136, r: 14, damage: 8, range: 165, attackCd: 1.15,
      color: '#ffbe8d', visual: 'dc', garrisonPower: 28,
      desc: '专职捕获抗原并沿淋巴管向 B 细胞呈递，周期为友军提供血量与攻击增益。'
    },
    eosinophil: {
      id: 'eosinophil', name: '嗜酸性粒细胞', tag: '重装功能 · 破盾爆破',
      category: 'combat', canCaptureAntigen: false,
      cost: 110, upgradeCost: 110,
      hp: 108, speed: 122, r: 15, damage: 30, range: 185, attackCd: 1.75,
      color: '#ff8fab', visual: 'eosinophil', garrisonPower: 40,
      desc: '造价昂贵的功能型重炮细胞！优先锁定生命与护盾之和最高的目标，无视护盾，对 Boss 与大型目标附带范围爆破伤害。'
    }
  };

  // Story Mode Tactical Boost Cards (3-pick in Story Chapters)
  var storyBoosts = [
    {
      id: 'rapid_present', name: 'MHC-II 高速呈递', tag: '抗体体系',
      desc: '抗原捕获范围 +45%，B 细胞接收抗原后的分裂激活时间减半。',
      effect: { antigenReach: 1.45, bcellCloneTimeMult: 0.5 }
    },
    {
      id: 'clonal_expansion', name: '长效抗体', tag: '抗体体系',
      desc: '抗体降攻/降防/抑繁殖持续时间 +50%。',
      effect: { antibodyDurationMult: 1.5 }
    },
    {
      id: 'fibrin_anchor', name: '整合素牢锚', tag: '地形抗性',
      desc: '对外伤出血外流与肺泡逆风阻力减免 55%，己方移速 +15%。',
      effect: { flowResist: 0.45, speedMult: 1.15 }
    },
    {
      id: 'lysosome_surge', name: '高能溶酶体', tag: '火力强化',
      desc: '全员伤害 +25%，巨噬消化回血 +3，中性粒酶恢复加速 25%。',
      effect: { damageMult: 1.25, digestHealBonus: 3, enzymeSpeedMult: 1.25 }
    },
    {
      id: 'cytokine_shield', name: '白介素协同护膜', tag: '团队生存',
      desc: '全体友军回复 35% 生命，最大生命 +20%，技能冷却 -22%。',
      effect: { hpMult: 1.2, healNow: 0.35, flareCdMult: 0.78 }
    },
    {
      id: 'latent_scanner', name: '干扰素潜伏雷达', tag: '反潜伏护细胞',
      desc: '对感染组织细胞伤害 +45%，范围攻击也能波及潜伏目标。',
      effect: { infectedDamageMult: 1.45 }
    }
  ];

  // Story Campaigns: Normal (harder than v0.2!) & Dark (dramatically harder + parasite macrophage + terminal finale!)
  var storyCampaigns = {
    normal: {
      id: 'normal',
      name: '常规剧情 · 病原入侵实录',
      subtitle: '强化版常规病案：完整演绎病原侵入→繁殖→抗体反击→清除的全过程（含开局动画与三选一加成）',
      diseases: [
        {
          id: 'norm_wound',
          name: '病案一：深层表皮化脓外伤',
          summary: '锐器划破皮肤表层，金葡菌与链球菌涌入真皮细胞间隙。',
          chapters: [
            {
              id: 'n1_1', index: 1, title: '1-1 · 皮肤破口与窄缝跨壁',
              organ: 'skin', eventType: 'wound', difficulty: 'mid', repairSeconds: 38, xpReward: 85,
              introText: ['尖锐异物划开表皮，红细胞随伤口向表层外流！', '金黄色葡萄球菌正涌入皮肤细胞间隙……', '免疫小队沿薄壁血管抵达窄缝，压缩身躯突入真皮！'],
              brief: '表皮裂口引发强烈外流（随 25%/50%/75% 修复进度逐步减弱，且不拉动病原体）。绕行皮肤细胞障碍，保护皮肤细胞免被感染爆裂，坚守至封口！',
              objectives: '避开外流破口 → 坚持修复(38s)并全歼病原',
              freeAllies: ['neutrophil', 'bcell', 'macrophage'],
              waves: [{ kind: 'staph', count: 10 }, { kind: 'strepto', count: 6 }, { kind: 'rod', count: 4 }],
              boss: null
            },
            {
              id: 'n1_2', index: 2, title: '1-2 · 真皮繁殖与抗体反攻',
              organ: 'skin', eventType: 'infection', difficulty: 'mid', initialLatentCells: 2, xpReward: 105,
              introText: ['创口虽已闭合，但漏网的绿脓杆菌正在真皮深处繁殖！', '数颗真皮障碍细胞已被悄悄感染进入隐蔽潜伏……', '送抗原至绿色淋巴结，激活超远程抗体！'],
              brief: '绿脓杆菌与荚膜菌在广阔真皮层展开繁殖并感染皮肤细胞。让巨噬/树突捕获抗原后迅速脱战交予 B 细胞，用浆细胞抗体抑繁殖、识破潜伏！',
              objectives: '激活浆细胞抗体 → 歼灭繁殖菌群与潜伏皮肤细胞',
              freeAllies: ['macrophage', 'bcell', 'dc', 'nk'],
              waves: [{ kind: 'staph', count: 9 }, { kind: 'rod', count: 8 }, { kind: 'pneumo', count: 6 }],
              boss: null
            }
          ]
        },
        {
          id: 'norm_liver_gut',
          name: '病案二：消化道失衡与肝窦告急',
          summary: '生冷食物引发胃酸防线波动，沙门氏菌与幽门螺杆菌顺肠侵入肝窦。',
          chapters: [
            {
              id: 'n2_1', index: 3, title: '2-1 · 胃酸防线与幽门耐酸菌',
              organ: 'stomach', eventType: 'infection', difficulty: 'mid', initialLatentCells: 2, xpReward: 115,
              introText: ['耐酸的幽门螺杆菌钻入胃黏膜保护层，试图破坏胃壁细胞！', '常规杂菌在胃酸池中受创，但耐酸菌正迅速蔓延……', '免疫部队沿胃壁血管窄缝突入！'],
              brief: '善用胃酸区消耗常规细菌，同时避开强酸灼伤自己，精准清剿耐酸的幽门螺杆菌与潜伏胃黏膜细胞。',
              objectives: '利用胃酸地形 → 肃清耐酸病原体',
              freeAllies: ['macrophage', 'bcell', 'nk', 'neutrophil'],
              waves: [{ kind: 'pylori', count: 8 }, { kind: 'salmonella', count: 7 }, { kind: 'ecoli', count: 5 }],
              boss: null
            },
            {
              id: 'n2_2', index: 4, title: '2-2 · 肝窦阵列保卫战',
              organ: 'liver', eventType: 'infection', difficulty: 'high', initialLatentCells: 3, xpReward: 145,
              introText: ['漏网病原经门静脉冲入肝脏肝窦！', '密集排布的圆形肝细胞正面临连环感染与爆裂崩塌……', '调集多路 B 细胞与嗜酸性粒细胞守住肝窦防线！'],
              brief: '肝细胞阵列一旦大面积爆裂将彻底失去掩体并爆出海量病原！请高强度运转抗原呈递，优先识破并清理潜伏肝细胞。',
              objectives: '守住肝细胞阵列 → 击败芽孢巨兽先锋',
              freeAllies: ['dc', 'bcell', 'bcell', 'eosinophil', 'nk'],
              waves: [{ kind: 'salmonella', count: 8 }, { kind: 'clostrid', count: 5 }, { kind: 'pneumo', count: 6 }],
              boss: 'boss_cdiff'
            }
          ]
        },
        {
          id: 'norm_lung',
          name: '病案三：急性肺炎与心肺保卫',
          summary: '病原突破气管纤毛直插肺泡，引发呼吸潮汐下的全面免疫反击。',
          chapters: [
            {
              id: 'n3_1', index: 5, title: '3-1 · 气管纤毛阻击',
              organ: 'trachea', eventType: 'infection', difficulty: 'mid', initialLatentCells: 3, xpReward: 130,
              introText: ['寒流让气管纤毛摆动减缓，荚膜肺炎链球菌趁虚定植！', '纤毛上皮细胞已被病毒潜伏侵染……', '借助纤毛向上推力展开立体拦截！'],
              brief: '狭长气管内病原密度极高，利用 B 细胞抗体破荚膜并揭露潜伏上皮细胞，防止感染下移肺泡。',
              objectives: '守住气管通道 → 全歼肺炎链球菌群',
              freeAllies: ['bcell', 'dc', 'nk', 'neutrophil'],
              waves: [{ kind: 'pneumo', count: 10 }, { kind: 'latent', count: 5 }, { kind: 'rod', count: 6 }],
              boss: null
            },
            {
              id: 'n3_2', index: 6, title: '3-2 · 肺泡巨荚膜总决战',
              organ: 'lung', eventType: 'infection', difficulty: 'high', initialLatentCells: 3, xpReward: 180,
              introText: ['巨荚膜母体在肺泡深处苏醒，呼吸潮汐剧烈震荡！', '嗜酸性粒细胞破盾重炮与多组分裂浆细胞准备就绪！', '全军穿过肺毛细血管窄缝，决战肺泡！'],
              brief: '常规剧情终章！在周期呼吸气流中借肺泡上皮避风，以多路抗体削弱母体双防，嗜酸性粒细胞破盾斩杀！',
              objectives: '在肺泡潮汐中击败巨荚膜母体',
              freeAllies: ['macrophage', 'bcell', 'bcell', 'eosinophil', 'dc'],
              waves: [{ kind: 'pneumo', count: 9 }, { kind: 'latent', count: 5 }, { kind: 'acineto', count: 4 }],
              boss: 'boss_crypto'
            }
          ]
        }
      ]
    },
    dark: {
      id: 'dark',
      name: '暗黑剧情 · 免疫崩解录',
      subtitle: '极高难度致命病案：支持病原寄生巨噬细胞、大规模潜伏障碍细胞爆兵与绝症无尽坚守终章！',
      diseases: [
        {
          id: 'dark_parasite',
          name: '暗黑病案一：胞内寄生与败血风暴',
          summary: '高致死胞内病原寄生巨噬细胞并随血液扩散，防线濒临崩溃。',
          chapters: [
            {
              id: 'd1_1', index: 1, title: '暗 1-1 · 溃烂表皮与巨噬寄生',
              organ: 'skin', eventType: 'wound', difficulty: 'high', darkParasite: true, initialLatentCells: 4, repairSeconds: 48, xpReward: 185,
              introText: ['【暗黑警报】剧毒耐药菌撕裂皮肤防线，猛烈出血！', '它们甚至能直接寄生在巨噬细胞体内引爆反噬……', '在极度危险的外流与潜伏爆兵中杀出一条血路！'],
              brief: '【极高难度】暗黑模式下巨噬细胞可能被病原寄生（AI 巨噬倒计时爆裂，玩家巨噬持续扣血）！顶住 48 秒猛烈外流并防止皮肤细胞全部爆毁！',
              objectives: '顶住 48s 猛烈外流 → 熬过寄生危机并全歼敌军',
              freeAllies: ['neutrophil', 'bcell', 'bcell', 'dc', 'eosinophil'],
              waves: [{ kind: 'tb', count: 6 }, { kind: 'acineto', count: 7 }, { kind: 'rod', count: 9 }, { kind: 'staph', count: 8 }],
              boss: null
            },
            {
              id: 'd1_2', index: 2, title: '暗 1-2 · 心肌高压与耐药菌王',
              organ: 'heart', eventType: 'infection', difficulty: 'high', darkParasite: true, initialLatentCells: 4, xpReward: 235,
              introText: ['【致命蔓延】被寄生的巨噬细胞将耐药菌带入了心脏泵站！', 'MRSA 菌王挟海量耐药护卫冲击心肌防线……', '一旦心脏失守，全身循环将在数分钟内崩溃！'],
              brief: '【极高难度】在高压心跳血流中迎战 MRSA 耐药菌王与大批耐药精英，全力运转多只 B 细胞抗体压制其攻防与繁殖！',
              objectives: '守住心脏心肌 → 斩杀 MRSA 耐药菌王',
              freeAllies: ['bcell', 'bcell', 'dc', 'nk', 'eosinophil'],
              waves: [{ kind: 'acineto', count: 7 }, { kind: 'pneumo', count: 8 }, { kind: 'rod', count: 8 }, { kind: 'tb', count: 5 }],
              boss: 'boss'
            }
          ]
        },
        {
          id: 'dark_terminal',
          name: '暗黑病案二：绝症 · 全身系统性免疫崩解',
          summary: '100% 致死级绝症侵袭，潜伏细胞连环爆裂，终章为无时间上限的惨烈死守。',
          chapters: [
            {
              id: 'd2_1', index: 3, title: '暗 2-1 · 肠道潜伏连环大爆裂',
              organ: 'gut', eventType: 'infection', difficulty: 'high', darkParasite: true, initialLatentCells: 6, xpReward: 245,
              introText: ['【绝症前兆】开局已有 6 颗肠上皮障碍细胞进入深度潜伏！', '若未在倒计时内以抗体识破清除，它们将接连炸毁防线并原地爆兵！', '不惜一切代价启动多路浆细胞火力网！'],
              brief: '【极高难度】6 颗初始潜伏细胞随时可能连环爆裂！高密度病原＋寄生威胁，全面考验抗原呈递与嗜酸/NK 协同。',
              objectives: '扼杀潜伏连环爆裂 → 歼灭肠道死潮',
              freeAllies: ['dc', 'bcell', 'bcell', 'nk', 'eosinophil'],
              waves: [{ kind: 'latent', count: 7 }, { kind: 'pylori', count: 7 }, { kind: 'salmonella', count: 9 }, { kind: 'clostrid', count: 5 }],
              boss: null
            },
            {
              id: 'd2_2', index: 4, title: '暗 2-2 · 绝症终战（无尽抗争）',
              organ: 'muscle', eventType: 'infection', difficulty: 'high', darkParasite: true, terminalMode: true, initialLatentCells: 6, xpReward: 320,
              introText: ['【绝症终章】病原已全面进化，骨骼肌与全身防线逼近极限。', '本关达成击破母巢目标后不会立刻结束——', '你将带领最后的免疫细胞战斗至身体彻底撑不住的最后一刻！'],
              brief: '【绝症机制】击败生物被膜母巢即达成通关奖励资格，但绝症不会停止反扑：战局将继续涌入狂潮直至指挥官倒下，记录你的最终坚守时长与歼敌数！',
              objectives: '击破母巢达成通关资格 → 死战到底（无时间上限）',
              freeAllies: ['macrophage', 'bcell', 'bcell', 'dc', 'nk', 'eosinophil'],
              waves: [{ kind: 'rod', count: 9 }, { kind: 'acineto', count: 7 }, { kind: 'latent', count: 6 }, { kind: 'tb', count: 5 }],
              boss: 'boss_biofilm'
            }
          ]
        }
      ]
    }
  };

  function flattenTrack(trackId) {
    var track = storyCampaigns[trackId];
    if (!track) return [];
    var out = [];
    track.diseases.forEach(function (d) {
      d.chapters.forEach(function (c) {
        out.push(Object.assign({}, c, { track: trackId, diseaseId: d.id, diseaseName: d.name }));
      });
    });
    return out;
  }

  var storyTracks = {
    normal: flattenTrack('normal'),
    dark: flattenTrack('dark')
  };

  var storyMissions = storyTracks.normal.map(function (c) {
    return Object.assign({}, c, { chapter: c.index });
  });

  // Free Mode Outbreak Templates (Low / Mid / High difficulty tiers!)
  var freeEvents = [
    {
      id: 'kidney_filter', organ: 'kidney', eventType: 'infection', difficulty: 'mid',
      title: '肾小球防线告急', kind: '中危感染 · 弧形掩体',
      desc: '穿过肾小管间隙，清理藏在滤过环内的菌群。', severity: 2, xp: 105,
      waves: [{ kind: 'staph', count: 8 }, { kind: 'rod', count: 5 }], boss: null
    },
    {
      id: 'kidney_cancer', organ: 'kidney', eventType: 'cancer', difficulty: 'high',
      title: '肾脏异常增殖', kind: '癌细胞 · 接触转化',
      desc: '血管两岸各有一处病灶。紫色癌细胞每 4 秒分裂，接触正常细胞 2 秒即可转化，优先清除数字较大的母体。',
      severity: 3, xp: 185, waves: [], boss: null
    },
    {
      id: 'gut_parasite', organ: 'gut', eventType: 'parasite', difficulty: 'high',
      title: '肠道巨型寄生虫', kind: '寄生虫 · 产卵孵化',
      desc: '寄生虫仅瞄准健康细胞（范围攻击顺带波及友军），每毁 2 颗细胞产下一枚带自修减伤盾的虫卵！请用嗜酸性粒细胞破盾速清。',
      severity: 3, xp: 190, waves: [], boss: 'parasite'
    },
    {
      id: 'skin_scratch_low', organ: 'skin', eventType: 'wound', difficulty: 'low', repairSeconds: 26,
      title: '轻度表皮擦伤', kind: '低危外伤 · 出血修复',
      desc: '少量金葡菌从擦伤处渗入，驻防细胞往往即可自行搞定，亦可亲临支援。',
      severity: 1, xp: 55,
      waves: [{ kind: 'staph', count: 6 }, { kind: 'strepto', count: 3 }], boss: null
    },
    {
      id: 'skin_laceration_high', organ: 'skin', eventType: 'wound', difficulty: 'high', repairSeconds: 42,
      title: '深层皮肤撕裂伤', kind: '高危外伤 · 可手动调兵',
      desc: '大面积出血外流＋大批耐药菌涌入真皮细胞阵！开放手动调兵编组。',
      severity: 3, xp: 155,
      waves: [{ kind: 'staph', count: 10 }, { kind: 'rod', count: 8 }, { kind: 'acineto', count: 5 }], boss: null
    },
    {
      id: 'muscle_strain_mid', organ: 'muscle', eventType: 'wound', difficulty: 'mid', repairSeconds: 34,
      title: '运动肌束微撕裂', kind: '中危外伤 · 肌细胞渗血',
      desc: '梭形肌细胞间隙发炎渗血，厌氧菌与绿脓杆菌趁虚繁殖。',
      severity: 2, xp: 95,
      waves: [{ kind: 'rod', count: 8 }, { kind: 'clostrid', count: 4 }, { kind: 'staph', count: 6 }], boss: null
    },
    {
      id: 'muscle_mrsa_high', organ: 'muscle', eventType: 'infection', difficulty: 'high', initialLatentCells: 3,
      title: '深层肌束 MRSA 突袭', kind: '高危首领 · 可手动调兵',
      desc: '耐药菌王潜伏在肌纤维障碍后方大举繁殖，须手动调配破盾嗜酸与多路 B 细胞！',
      severity: 3, xp: 195,
      waves: [{ kind: 'staph', count: 9 }, { kind: 'pneumo', count: 6 }, { kind: 'rod', count: 6 }], boss: 'boss'
    },
    {
      id: 'lung_cold_mid', organ: 'lung', eventType: 'infection', difficulty: 'mid', initialLatentCells: 2,
      title: '肺泡飞沫潜伏潮', kind: '中危感染 · 潜伏爆裂',
      desc: '肺炎链球菌与潜伏病毒侵入肺泡上皮，及时激活抗体识破潜伏。',
      severity: 2, xp: 105,
      waves: [{ kind: 'pneumo', count: 9 }, { kind: 'latent', count: 4 }, { kind: 'staph', count: 5 }], boss: null
    },
    {
      id: 'trachea_cough_low', organ: 'trachea', eventType: 'infection', difficulty: 'low',
      title: '气管轻度上感', kind: '低危感染 · 纤毛阻击',
      desc: '少量飞沫菌附着气管壁，依靠纤毛带与常规驻防即可压制。',
      severity: 1, xp: 60,
      waves: [{ kind: 'strepto', count: 5 }, { kind: 'pneumo', count: 4 }], boss: null
    },
    {
      id: 'heart_sepsis_high', organ: 'heart', eventType: 'infection', difficulty: 'high', initialLatentCells: 3,
      title: '心肌菌血症危机', kind: '高危首领 · 可手动调兵',
      desc: '大批高毒菌冲入心脏泵站！手动调兵集结精锐在高压血流中拦截。',
      severity: 3, xp: 200,
      waves: [{ kind: 'acineto', count: 6 }, { kind: 'rod', count: 8 }, { kind: 'pneumo', count: 6 }], boss: 'boss_crypto'
    },
    {
      id: 'stomach_pylori_mid', organ: 'stomach', eventType: 'infection', difficulty: 'mid', initialLatentCells: 2,
      title: '胃黏膜幽门菌活跃', kind: '中危感染 · 耐酸侵袭',
      desc: '幽门螺杆菌躲避胃酸持续侵染胃壁细胞，需要免疫小队定点清除。',
      severity: 2, xp: 100,
      waves: [{ kind: 'pylori', count: 8 }, { kind: 'salmonella', count: 6 }], boss: null
    },
    {
      id: 'liver_virus_high', organ: 'liver', eventType: 'infection', difficulty: 'high', initialLatentCells: 4,
      title: '肝窦病毒连环潜伏', kind: '高危感染 · 可手动调兵',
      desc: '多颗肝细胞被悄悄感染进入潜伏状态，须立即调兵启用多只 B 细胞识破！',
      severity: 3, xp: 175,
      waves: [{ kind: 'latent', count: 6 }, { kind: 'clostrid', count: 5 }, { kind: 'rod', count: 7 }], boss: 'boss_cdiff'
    },
    {
      id: 'gut_meal_low', organ: 'gut', eventType: 'infection', difficulty: 'low',
      title: '肠道轻度菌群波动', kind: '低危感染 · 益生菌协防',
      desc: '外源沙门氏菌小幅滋生，肠道双歧杆菌与驻防 AI 会主动迎战。',
      severity: 1, xp: 60,
      waves: [{ kind: 'salmonella', count: 5 }, { kind: 'ecoli', count: 4 }], boss: null
    },
    {
      id: 'vessel_surge_mid', organ: 'vessel', eventType: 'infection', difficulty: 'mid',
      title: '主动脉游离菌流', kind: '中危循环感染',
      desc: '游离耐药菌试图借主动脉高速扩散至各器官，顺流截击！',
      severity: 2, xp: 115,
      waves: [{ kind: 'rod', count: 7 }, { kind: 'acineto', count: 5 }, { kind: 'staph', count: 6 }], boss: null
    }
  ];

  window.BodyWorldData = {
    regions: regions,
    organs: organs,
    vascularLinks: vascularLinks,
    bodyStates: bodyStates,
    difficultyTiers: difficultyTiers,
    commanders: commanders,
    allyUnits: allyUnits,
    storyBoosts: storyBoosts,
    storyCampaigns: storyCampaigns,
    storyTracks: storyTracks,
    storyMissions: storyMissions,
    freeEvents: freeEvents
  };
}());
