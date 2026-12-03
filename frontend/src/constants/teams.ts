export interface VctTeam {
  id: string;
  name: string;
  tag: string;
  region: string;
  // Abweichende Schreibweisen aus der API
  aliases?: string[];
}

export const VCT_TEAMS: VctTeam[] = [
  // --- AMERICAS ---
  { id: "120", name: "100 Thieves", tag: "100T", region: "Americas" },
  { id: "188", name: "Cloud9", tag: "C9", region: "Americas", aliases: ["Cloud 9"] },
  { id: "5248", name: "Evil Geniuses", tag: "EG", region: "Americas" },
  { id: "2406", name: "FURIA", tag: "FUR", region: "Americas" },
  { id: "2355", name: "KRÜ Esports", tag: "KRÜ", region: "Americas" },
  { id: "2359", name: "Leviatán", tag: "LEV", region: "Americas" },
  { id: "6961", name: "LOUD", tag: "LOUD", region: "Americas", aliases: ["LOUD Esports"] },
  { id: "7386", name: "MIBR", tag: "MIBR", region: "Americas" },
  { id: "1034", name: "NRG", tag: "NRG", region: "Americas" },
  { id: "2", name: "Sentinels", tag: "SEN", region: "Americas" },
  { id: "11058", name: "G2 Esports", tag: "G2", region: "Americas" },
  { id: "427", name: "ENVY", tag: "NV", region: "Americas", aliases: ["Team Envy"] },

  // --- EMEA ---
  { id: "2593", name: "Fnatic", tag: "FNC", region: "EMEA" },
  { id: "474", name: "Team Liquid", tag: "TL", region: "EMEA" },
  { id: "2059", name: "Team Vitality", tag: "VIT", region: "EMEA" },
  { id: "8877", name: "Karmine Corp", tag: "KC", region: "EMEA" },
  { id: "4915", name: "Natus Vincere", tag: "NAVI", region: "EMEA" },
  { id: "1001", name: "Team Heretics", tag: "TH", region: "EMEA" },
  { id: "14419", name: "GIANTX", tag: "GX", region: "EMEA" },
  { id: "12694", name: "Gentle Mates", tag: "M8", region: "EMEA" },
  { id: "397", name: "BBL Esports", tag: "BBL", region: "EMEA" },
  { id: "1184", name: "FUT Esports", tag: "FUT", region: "EMEA" },
  { id: "6392", name: "Eternal Fire", tag: "EF", region: "EMEA" },
  { id: "3478", name: "PCIFIC Esports", tag: "PCF", region: "EMEA" },

  // --- PACIFIC ---
  { id: "624", name: "Paper Rex", tag: "PRX", region: "Pacific" },
  { id: "8185", name: "DRX", tag: "DRX", region: "Pacific", aliases: ["KIWOOM DRX"] },
  { id: "14", name: "T1", tag: "T1", region: "Pacific" },
  { id: "17", name: "Gen.G", tag: "GEN", region: "Pacific" },
  { id: "878", name: "Rex Regum Qeon", tag: "RRQ", region: "Pacific" },
  { id: "918", name: "Global Esports", tag: "GE", region: "Pacific" },
  { id: "278", name: "DetonatioN FocusMe", tag: "DFM", region: "Pacific" },
  { id: "5448", name: "ZETA DIVISION", tag: "ZETA", region: "Pacific" },
  { id: "11060", name: "Nongshim RedForce", tag: "NS", region: "Pacific" },
  { id: "11229", name: "VARREL", tag: "VL", region: "Pacific" },
  { id: "6199", name: "Team Secret", tag: "TS", region: "Pacific" },
  { id: "4050", name: "Full Sense", tag: "FS", region: "Pacific" },

  // --- CHINA ---
  { id: "1120", name: "EDward Gaming", tag: "EDG", region: "China" },
  { id: "12010", name: "Bilibili Gaming", tag: "BLG", region: "China" },
  { id: "11328", name: "FunPlus Phoenix", tag: "FPX", region: "China" },
  { id: "13576", name: "JDG Esports", tag: "JDG", region: "China", aliases: ["JD Gaming"] },
  { id: "1119", name: "All Gamers", tag: "AG", region: "China" },
  { id: "12064", name: "Nova Esports", tag: "NOVA", region: "China" },
  { id: "731", name: "TYLOO", tag: "TYL", region: "China" },
  { id: "13790", name: "Wolves Esports", tag: "WOL", region: "China" },
  { id: "12685", name: "Trace Esports", tag: "TE", region: "China" },
  { id: "14137", name: "Titan Esports Club", tag: "TEC", region: "China" },
  { id: "11981", name: "Dragon Ranger Gaming", tag: "DRG", region: "China" },
  { id: "13581", name: "Xi Lai Gaming", tag: "XLG", region: "China" }
];