// 劇情與題目文字。依 2017 年原版遊戲畫面與《學習任務與5E學習環歷程對照表》。
// type：story 整頁故事、pop 訊息框、bar 下方對話（預設）
export const CAST = { bosh: '博士倫', nas: '納瑟斯', lab: '科技實驗室超級電腦' };
export const INTRO = [
  { type: 'story', scene: 'nova', center: true, title: '幻影迴旋：星際傳奇', text: '前情提要：\n\n宇宙，人類的終極邊疆。\n天文儀器顯示有一顆恆星突然發生爆炸，\n出現了超級風暴向地球席捲而來，\n地球上的一切陷入了混亂之中！' },
  { type: 'story', scene: 'nova', center: true, title: '幻影迴旋：星際傳奇', text: '各國領袖召集最優秀的科學家們研商對策，\n由最厲害的博士倫科學家領軍，\n成立跨國科技實驗室，共同研發隱形力場防護盾，\n保護地球免於受到超級風暴的襲擊。' },
  { type: 'story', scene: 'nova', center: true, title: '遊戲任務目標', text: '考量火種源與魔法石能源特性，\n提升火種源與魔法石能量，\n當科技實驗室提升到 200 點研發能量時，\n防護盾將能穩定運轉！' },
  { scene: 'room', who: 'lab', text: '我是超級電腦 Agent One。\n火種源就是 1 號電池，魔法石就是磁鐵。' },
  { scene: 'room', who: 'lab', text: '研發完成火種源與魔法石，\n防護盾將會開始運轉！' },
];
export const BRIEF = {
  '3-2-1': [
    { type: 'story', scene: 'alert', title: '緊急警戒', text: '超級風暴加速逼近地球中！\n在星際中，地球的隱形防護盾是層保護，\n科學家需應用火種源與魔法石，\n才能自由控制「隱形防護盾」！' },
    { type: 'story', scene: 'room', title: '科學家討論研發問題', text: '納瑟斯與博士倫正在實驗室中交談，\n納瑟斯認為防護盾隱形力場需要再做測試。', cast: ['bosh', 'nas'] },
    { type: 'pop', scene: 'room', who: 'bosh', title: '博士倫', text: '我們一次只改變一樣東西。\n先改變魔法石方向，火種源不要動。\n先預測，再動手！' },
  ],
  '3-2-2': [{ scene: 'room', who: 'nas', text: '這次換火種源。\n魔法石不要動，只改變火種源方向。' }],
  '3-2-3': [
    { scene: 'room', who: 'nas', text: '只改變一個，旋轉方向就會相反。\n那兩個一起改變呢？' },
    { scene: 'room', who: 'bosh', text: '好問題！\n別急著告訴我答案，先說出你的預測。' },
  ],
};
export const LEVEL_TEXT = {
  '3-2-1': { name: '改變魔法石方向', plan: '改變魔法石方向', task: '把磁鐵翻面，讓 N 極向下。電池不動。' },
  '3-2-2': { name: '改變火種源方向', plan: '改變火種源方向', task: '把電池翻面，讓正極向下。磁鐵不動。' },
  '3-2-3': { name: '兩個一起改變', plan: '兩個方向都改變', task: '電池和磁鐵都翻面：正極向下，N 極也向下。' },
};
export const CAUSES = [['current', '電流方向相反'], ['field', '磁力方向相反'], ['both', '兩個都相反']];
export const EXPLAIN = {
  '3-2-1': '磁力方向反了，電流沒變。受力跟著反向，所以從順時針變成逆時針。',
  '3-2-2': '電流方向反了，磁力沒變。受力一樣會反向，所以也是逆時針。',
  '3-2-3': '電流和磁力都反了。反向兩次等於沒有反向，還是順時針。',
};
export const DONE = {
  '3-2-1': [{ who: 'bosh', text: '太棒了！恭喜你得到了珍貴的研發能量！\n接下來換火種源。' }],
  '3-2-2': [{ who: 'nas', text: '太棒了！改變火種源方向，\n也能變換隱形力場方向。' }],
  '3-2-3': [{ who: 'bosh', text: '兩個一起改變，方向不變！\n記住這個道理，風暴就要來了。' }],
};
export const STORM = {
  before: [
    { type: 'story', scene: 'nova', title: '即刻防禦', text: '最後的考驗即將來臨，\n納瑟斯通過考驗可以獲得榮譽科學家之封號。' },
    { type: 'story', scene: 'alert', title: '納瑟斯', text: '在 20 秒限制內，\n決定火種源與魔法石的組合，\n讓防護盾逆時針旋轉，擋下風暴！', cast: ['lab', 'nas'] },
  ],
  after: [{ who: 'nas', text: '擋下來了！\n只要改變其中一個，方向就會相反。' }, { who: 'bosh', text: '做得好！\n這不是魔法，一切都是科學。' }],
};
// 主選單。沒有列在 game.js LEVELS 的任務還沒做好
export const MENU = [
  { title: '任務一', items: [['1-1', '召喚魔法石魔幻力量'], ['1-2', '展現魔法石威力'], ['1-3', '尋找火種源的能量'], ['1-4', '引爆火種源中的魔幻力量']] },
  { title: '任務二', items: [['2-1', '組合防護盾'], ['2-2', '啟動隕石防護盾']] },
  { title: '任務三', items: [['3-1', '提升防護盾能量'], ['3-2-1', '改變魔法石方向'], ['3-2-2', '改變火種源方向'], ['3-2-3', '兩個一起改變'], ['3-3', '解開隱形力場封印'], ['3-4', '即刻防禦']] },
];
// 概念小教室：一頁一個概念，都用起始狀態（正極向上、N 極向上）說明，不透露任務答案
export const LESSON = {
  before: { learn: '動手之前，先認識三個概念。\n等一下你會用到它們！', play: '剛才你都親手試過了。\n現在把背後的道理整理清楚！' },
  pages: [
    { title: '磁力線：從 N 到 S', coil: false, layers: { field: true, current: false, force: false }, text: '在磁鐵外面，磁力線從 N 極走到 S 極。N 極向上時，磁鐵旁邊的磁力向下。' },
    { title: '電流：從正極流出', coil: true, layers: { field: false, current: true, force: false }, text: '電流從火種源的正極流出，沿著線圈兩側流到魔法石，再回到負極。' },
    { title: '受力：右手開掌定則', coil: true, hand: true, layers: { field: true, current: true, force: true }, text: '張開右手，拇指比電流，四指比磁力線，掌心推出去的方向就是受力。\n以 C 點為例：電流流向磁鐵，磁力向下，受力朝向設計圖的下緣。' },
  ],
};
