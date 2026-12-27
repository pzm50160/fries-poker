// 連線用的傳話筒：Supabase 的即時廣播。連線對打只轉送訊息，不存東西；帳號存在 pz_players（見 db/players.sql），只能透過函式存取
// 這把是「可以公開」的鑰匙（publishable key），本來就設計成放在網頁裡
export const RELAY_KEY = 'sb_publishable_nxikV7UaOTeemwN5T4TXRQ_rFx73PMc';
export const RELAY_URL = 'https://lkojnzprqqdmqhzzlqtb.supabase.co';
