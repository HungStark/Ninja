/* Shared, deterministic seal, loadout and combat rules. */
(function (root) {
  const keys = ['q', 'w', 'e', 'r', 'a', 's', 'd', 'f', 'z', 'x', 'c', 'v'];
  const elements = [
    { id: 'fire', name: 'Hỏa', glyph: '火', color: '#ff844b', prefix: 'qw', speed: 20, power: 1.12 },
    { id: 'water', name: 'Thủy', glyph: '水', color: '#50baff', prefix: 'we', speed: 18, power: 1 },
    { id: 'lightning', name: 'Lôi', glyph: '雷', color: '#c6a2ff', prefix: 'er', speed: 29, power: .92 },
    { id: 'wind', name: 'Phong', glyph: '風', color: '#9fe9ce', prefix: 'ra', speed: 25, power: .95 },
    { id: 'earth', name: 'Thổ', glyph: '土', color: '#d9ae69', prefix: 'as', speed: 15, power: 1.2 },
    { id: 'light', name: 'Quang', glyph: '光', color: '#ffe6a0', prefix: 'sd', speed: 27, power: .94 },
    { id: 'dark', name: 'Ám', glyph: '闇', color: '#e284d3', prefix: 'df', speed: 20, power: 1.08 },
    { id: 'wood', name: 'Mộc', glyph: '木', color: '#9ed26c', prefix: 'fz', speed: 17, power: 1.02 },
    { id: 'ice', name: 'Băng', glyph: '氷', color: '#a6edff', prefix: 'zx', speed: 21, power: 1.04 }
  ];
  const titles = {
    light: ['Quang cầu', 'Quang thương', 'Quang liên kích', 'Quang thuẫn', 'Quang kính'],
    wood: ['Mộc đạn', 'Mộc thương', 'Mộc liên kích', 'Mộc thành', 'Mộc phản'],
    ice: ['Băng cầu', 'Băng thương', 'Băng liên kích', 'Băng bích', 'Băng kính']
  };
  const variants = [
    { kind: 'attack', style: 'orb', rank: 'D', suffix: '', cost: 23, damage: 38, size: .4, count: 1, subtitle: 'Đạn cơ bản • một mục tiêu' },
    { kind: 'attack', style: 'lance', rank: 'B', suffix: 'df', cost: 29, damage: 46, size: .22, count: 1, subtitle: 'Mũi xuyên nhanh • sát thương cao' },
    { kind: 'attack', style: 'volley', rank: 'S', suffix: 'cvzx', cost: 51, damage: 58, size: .25, count: 3, subtitle: 'Ba đạn mạnh xòe ngang • vùng sát thương lớn' },
    { kind: 'defense', style: 'barrier', rank: 'C', suffix: 'a', cost: 21, damage: 0, shield: 65, duration: 4.5, subtitle: 'Khiên hấp thụ • 4,5 giây' },
    { kind: 'defense', style: 'reflect', rank: 'A', suffix: 'zxc', cost: 27, damage: 0, shield: 25, duration: 2.8, subtitle: 'Phản lại một đạn • 2,8 giây' }
  ];
  // Shared Phong benchmarks: quick projectiles and large travelling techniques.
  const flightSpeeds = { quick: 29, heavy: 22 };
  // Recipes are randomized once and kept stable for learning and saved loadouts.
  // Each element keeps its unique prefix; suffixes use only the other ten seals.
  // Keep the saved fire IDs while replacing their formulas and behavior.
  const fireSpells = [
    { id: 'fire-volley', name: 'Hỏa Vũ Liên Châu', kind: 'attack', style: 'volley', rank: 'B', sequence:[...'qw'],cooldown:4, cost: 15, damage:6, baseDamage:6, size: .075, count: 3, speed: flightSpeeds.quick, holdTime: .5, salvoInterval: .1, subtitle:'Ba hỏa cầu quay quanh người thi triển và tự phóng tới địch gần.' },
    { id: 'fire-lance', name: 'Hỏa Long Cuồng Vũ', kind: 'attack', style: 'dragon', rank: 'S', sequence:[...'qwfar'],cooldown:20, cost: 51, damage: 104, size: .72, count: 1, speed: flightSpeeds.heavy, subtitle:'Rồng lửa bay một vòng quanh bạn rồi lao theo hướng ngắm tại thời điểm phóng, nổ trong bán kính 3,5 m và gây bỏng.' },
    { id: 'fire-meteor', name: 'Thiên Hỏa Vẫn Tinh', kind: 'attack', style: 'meteor', rank: 'SS', sequence:[...'qwrera'],cooldown:35, cost: 77, damage: 150, size: 1.5, count: 1, speed: flightSpeeds.heavy, blastRadius: 5.5, subtitle: 'Thiên thạch từ trời • nổ lan bán kính 5,5 m' },
    { id: 'fire-barrier', name: 'Liệt Diễm Bùng Phát', kind: 'defense', style: 'ignite', rank: 'C', sequence:[...'qwz'],cooldown:8, cost: 21, damage: 0, count: 0, requiresBurn:true, subtitle: 'Tiêu thụ 1–5 tầng bỏng • bốc cháy gây 10 / 20 / 30 / 45 / 60 sát thương' },
    { id: 'fire-reflect', name: 'Hỏa Bích Thiên Thành', kind: 'defense', style: 'firewall', rank: 'A', sequence:[...'qwc'],cooldown:13, cost: 23, damage: 0, shield: 120, duration:9, count: 0, wallWidth: 7, wallHeight: 4.2, subtitle: 'Tường lửa phía trước • chặn đạn, tồn tại 9 giây' }
  ].map(s => ({ ...s, element: 'fire', glyph: '火', color: '#ff844b', heal: 0, shield: s.shield || 0 }));
  // Preserve saved water IDs; the former lance/volley/reflect now have water-specific behavior.
  // Explicit base damage; shared strength and equipment scale it during combat.
  const waterSpells = [
    { id: 'water-lance', name: 'Huyền Thủy Lao Lung', kind: 'attack', style: 'prison', rank: 'A', sequence:[...'wev'],cooldown:10, cost: 33, damage: 14.4, size: .55, count: 1, speed: flightSpeeds.quick, controlDuration:2, subtitle:'Ném cầu nước theo vòng cung đến điểm ngắm. Sau khi tiếp đất 0,5 giây, giam địch đầu tiên còn trong vùng trong 2 giây.', radius:2.2 },
    { id: 'water-volley', name: 'Thiên Chu Trấn Hải', kind: 'attack', style: 'boat', rank: 'S', sequence:[...'werdx'],cooldown:22, cost: 51, damage: 108, size: 1.7, count: 1, speed: flightSpeeds.heavy, blastRadius: 3.5, controlDuration:1, subtitle:'Cưỡi thuyền ở tốc độ 10 m/s trong 5 giây. Nhấn G hoặc đợi hết giờ để phóng thuyền. Thân thuyền gây choáng, hai sóng bên gây nửa sát thương.' },
    { id: 'water-tsunami', name: 'Thương Hải Nộ Triều', kind: 'attack', style: 'tsunami', rank: 'SS', sequence:[...'wercva'],cooldown:30, cost: 67, damage: 79, size: 1, count: 1, speed: flightSpeeds.heavy, waveWidth: 12, waveHeight: 5, subtitle: 'Sóng lớn cuốn chiêu thức • đẩy phân thân ra sau đối thủ, không phá hủy • sát thương vừa phải' },
    { id: 'water-barrier', name: 'Thủy Bộc Phá Không', kind: 'attack', style: 'waterbubbles', rank: 'C', sequence:[...'we'], cost: 17, damage:7.5, duration:1, detonationInterval:.25, cooldown:5, count:4, size:.5, placementRadius:2.1, blastRadius:2.8, subtitle:'4 bong bóng nổ lần lượt ở giây 0,25–0,5–0,75–1 • mỗi quả 7,5 sát thương gốc, bán kính 2,8 m • nhận đầy đủ hệ số tăng sát thương • hồi 5 giây' },
    { id: 'water-reflect', name: 'Huyền Thủy Hộ Thuẫn', kind: 'defense', style: 'waterwall', rank: 'B', sequence:[...'wef'],cooldown:12, cost: 21, damage: 0, shield: 95, duration:8, count: 0, wallRadius: 2.2, subtitle: 'Khiên nước tròn trước mặt • chặn chiêu bay qua mặt chắn' }
  ].map(s => ({ ...s, baseDamage:s.damage, element: 'water', glyph: '水', color: '#50baff', heal: 0, shield: s.shield || 0 }));
  // Keep saved lightning IDs while giving each art its own behavior.
  const lightningSpells = [
    { id: 'lightning-lance', name: 'Lôi Đình Nhất Kích', kind: 'attack', style: 'lance', rank: 'B', sequence:[...'er'],cooldown:4, cost: 15, damage:22, baseDamage:22, size: .3, count: 1, speed: 38, subtitle: 'Thương sét dài • mũi nhọn và đuôi điện' },
    { id: 'lightning-volley', name: 'Lôi Điểu Phá Thiên', kind: 'attack', style: 'bird', rank: 'S', sequence:[...'erxqx'],cooldown:20, cost: 51, damage: 102, size: .9, count: 1, speed: 27, subtitle:'Đập tay xuống đất, hóa Lôi Điểu trong 2 giây. Điều khiển chim bay xuyên vật thể ở tốc độ 16 m/s, miễn sát thương và gây sát thương một lần cho mỗi địch chạm phải.', duration:2 },
    { id: 'lightning-thunder', name: 'Thiên Lôi Giáng Thế', kind: 'attack', style: 'thunder', rank: 'SS', sequence:[...'erfzvq'],cooldown:35, cost: 77, damage:25, size: 1, count:6, speed: 0, blastRadius: 4.5, chargeTime: .98, subtitle:'Đám mây đánh sét mỗi giây trong 6 giây, 25 sát thương mỗi tia. Sét ưu tiên mục tiêu bị từ tính.', duration:6 },
    { id: 'lightning-barrier', name: 'Lôi Mạch Tê Liệt', kind: 'defense', style: 'discharge', rank: 'C', sequence:[...'era'],cooldown:10, cost: 21, damage: 0, count: 0, requiresStatic:true, subtitle: 'Tiêu thụ 1–3 điểm tĩnh điện • choáng 0,5 / 1 / 2 giây, sau đó từ tính hút chiêu Lôi 3 / 5 / 7 giây' },
    { id: 'lightning-reflect', name: 'Lôi Đình Kết Giới', kind: 'defense', style: 'stormfield', rank: 'A', sequence:[...'erqw'],cooldown:8, cost: 31, damage: 0, shield: 0, duration: 5, count: 0, fieldRadius: 9, fieldHeight: 8, slowFactor: .05, subtitle: 'Kết giới quanh người lệch 1,5 m về phía địch trong 6 giây • đạn địch còn 5% tốc độ trong vùng' }
  ].map(s => ({ ...s, element: 'lightning', glyph: '雷', color: '#c6a2ff', heal: 0, shield: s.shield || 0 }));
  const windSpells = [
    {id:'wind-orb',name:'Vô Ảnh Phong Đao',kind:'attack',style:'windslash',rank:'D',sequence:[...'ra'],cooldown:4,cost: 11,damage:12,size:.55,speed:flightSpeeds.quick,count:3,subtitle:'Ba nhát chém bằng tay tiếp theo phóng kiếm khí, mỗi lượt gây 12 sát thương. Lượt thứ ba rộng gấp đôi.'},
    {id:'wind-volley',name:'Cuồng Phong Toàn Vũ',kind:'attack',style:'tornado',rank:'S',sequence:[...'rasw'],cooldown:12,cost: 41,damage:70,size:1.15,speed:flightSpeeds.heavy,count:1,controlDuration:2,subtitle:'Lốc xoáy 3D lao tới · 70 sát thương, hất tung và khóa đối thủ 2 giây'},
    {id:'wind-lance',name:'Phong Nhận Loạn Vũ',kind:'attack',style:'aircombo',rank:'B',sequence:[...'rae'],cooldown:10,cost: 17,damage:60,count:4,duration:2,requiresAirborne:true,subtitle:'Chém địch bị Cuồng Phong Toàn Vũ hất tung 4 lần trong 2 giây rồi trở về. Mỗi nhát gây 15 sát thương và dùng 1 lượt Vô Ảnh Phong Đao nếu còn.'},
    {id:'wind-barrier',name:'Phong Thuẫn Thiên Thành',kind:'defense',style:'windwall',rank:'A',sequence:[...'raz'],cooldown:13,cost: 21,damage:8,shield:0,duration:5,count:0,wallWidth:7,wallHeight:5,subtitle:'Giảm 25% sát thương nhận vào trong 5 giây. Khi tan, khiên phóng một luồng gió theo hướng ngắm.'},
    {id:'wind-reflect',name:'Phong Linh Triệu Hoán',kind:'defense',style:'windspirit',rank:'SS',sequence:[...'raqxzx'],cooldown:24,cost: 65,damage:0,count:0,duration:5,formation:1.8,guardWidth:8,guardRange:10,guardHeight:10,subtitle:'Vùng gió bán kính 10 m đẩy ngược đạn và tia, thổi dạt độc. Khi gặp sóng thần hoặc Tuyết Táng của địch, tinh linh và chiêu đó cùng tan biến.'}
  ].map(s=>({...s,element:'wind',glyph:'風',color:'#9fe9ce',heal:0,shield:s.shield||0}));
  // Keep all five saved Light IDs while replacing their spells.
  const earthSpells = [
    {id:'earth-orb',name:'Địa Mạch Phá Kích',kind:'attack',style:'earthspikes',rank:'D',sequence:[...'as'],cooldown:4,cost: 11,damage:26,count:1,duration:3,range:36,speed:32,subtitle:'Chạy ngầm làm đất nứt và nhô nhẹ, tới đối thủ mới bật gai · 26 sát thương · để lại gờ đá trong 3 giây'},
    {id:'earth-lance',name:'Vạn Thứ Xuyên Địa',kind:'attack',style:'earthcraterspikes',rank:'B',sequence:[...'ase'],cooldown:8,cost: 29,damage:50,count:1,radius:5,requiresCrater:true,subtitle:'Cần hố Địa Bộc Thiên Tinh của bạn · phủ chông dưới đáy hố tới khi hố biến mất · 50 sát thương một lần khi chạm chông'},
    {id:'earth-volley',name:'Sơn Hà Nghịch Chuyển',kind:'attack',style:'earthquake',rank:'S',sequence:[...'asdx'],cooldown:24,cost: 51,damage:20,count:5,duration:5,residualTime:5,radius:5.8,subtitle:'Địa hình nhấp nhô 5 đợt trong 5 giây · mỗi đợt 20 sát thương · địa hình gồ ghề còn lại 5 giây'},
    {id:'earth-barrier',name:'Đại Địa Hộ Thành',kind:'defense',style:'earthwall',rank:'A',sequence:[...'asq'],cooldown:14,cost: 25,damage:0,count:0,duration:10,shield:130,wallWidth:7,wallHeight:3.2,subtitle:'Tường đá cong trước mặt · chặn đạn và đường đi · 130 độ bền, nứt dần trong 10 giây'},
    {id:'earth-reflect',name:'Địa Bộc Thiên Tinh',kind:'attack',style:'earthgravity',rank:'SS',sequence:[...'asvcwc'],cooldown:40,cost: 77,damage:135,count:1,chargeTime:1,liftHeight:5,pullTime:5.4,pullSpeed:10,pullAcceleration:42,liftBatchSize:5,liftBatchInterval:.2,holdTime:3,fallTime:.65,craterTime:1.5,radius:5.5,craterRadius:6.5,captureDamage:60,fallDamage:75,subtitle:'Ném lõi đen, nứt đất, nâng mảng trung tâm rồi gom từng đợt đá · giam 3 giây, gây 60 rồi 75 khi rơi · hố biến mất 1,5 giây sau khi địch rơi'}
  ].map(s=>({...s,element:'earth',glyph:'土',color:'#d9ae69',heal:0,shield:s.shield||0}));
  const lightSpells = [
    {id:'light-orb',name:'Cực Quang Xuyên Kích',kind:'attack',style:'lightray',rank:'D',sequence:[...'sd'],cooldown:4,cost: 11,damage:26,count:1,chargeTime:.08,range:55,subtitle:'Tia laser thẳng trắng–vàng · 26 sát thương; qua cầu thủy tinh thành 7 sắc và 45,5 sát thương'},
    {id:'light-barrier',name:'Cực Quang Thất Sắc',kind:'attack',style:'rainbowray',rank:'S',sequence:[...'sdex'],cooldown:12,cost: 27,damage:35,count:1,subtitle:'Bắn tia laser cầu vồng gây 35 sát thương.', chargeTime:0.08, range:55, spectrum:7},
    {id:'light-lance',name:'Kính Giới Phản Quang',kind:'attack',style:'lightdome',rank:'S',sequence:[...'sdzwcw'],cooldown:30,cost: 49,damage:20,count:0,duration:10,domeRadius:6.2,domeBuildTime:1,subtitle:'Gương rơi ghép vòm trong 1 giây · được đi ra khỏi vòm · khóa G khi chưa thoát hẳn · tốc độ còn 25% trong và ở mép vòm, chạm mép lần đầu choáng 1 giây · tồn tại 10 giây · mỗi laser nảy gây 20 sát thương/giây, tia 7 sắc giữ nguyên màu và gây 35 · nhiều laser cộng dồn'},
    {id:'light-reflect',name:'Thiên Kính Phản Quang',kind:'defense',style:'lightmirror',rank:'A',sequence:[...'sda'],cooldown:8,cost: 17,damage:0,count:0,shield:120,duration:2.5,subtitle:'Gương trước mặt tồn tại 2,5 giây · 120 độ bền · phản các đòn tấn công bay tới từ phía trước, kể cả laser'},
    {id:'light-volley',name:'Thiên Giai Thánh Phạt',kind:'attack',style:'jacob',rank:'SS',sequence:[...'sdzfzx'],cooldown:35,cost: 77,damage:150,count:1,size:1,chargeTime:1.25,blastRadius:3.5,speed:0,subtitle:'Ngước nhìn trời rồi lia xuống theo cột sáng trắng–vàng giáng xuống · 150 sát thương trong bán kính 3,5 m'}
  ].map(s=>({...s,element:'light',glyph:'光',color:'#fff2bd',heal:0,shield:s.shield||0}));
  const darkSpells = [
    { id:'dark-orb', name:'U Minh Phân Ảnh', kind:'attack', style:'shadowclone', rank:'C', cooldown:2, sequence:[...'dfz'], cost: 10, damage:20, count:2, cloneCount:2, maxClones:4, upgradeDamage:30, subtitle:'Triệu hồi ngẫu nhiên chó hoặc bò bóng với tỷ lệ bằng nhau. Tối đa 4 phân ảnh gọi bằng chiêu này.' },
    { id:'dark-lance', name:'U Ảnh Tuyệt Sát', kind:'attack', style:'shadowcommand', rank:'B', sequence:[...'df'],cooldown:8, cost: 15, damage:20, count:1, requiresClones:true, subtitle:'Lấy đà rồi bám theo mục tiêu được chọn · chó 20, bò 30 sát thương · bị tường cản và trừ sát thương · ngoài lãnh địa biến mất, trong lãnh địa tự trồi lên lại' },
    { id:'dark-volley', name:'U Ảnh Huyễn Tượng', kind:'attack', style:'shadowbind', rank:'S', sequence:[...'dfwq'],cooldown:20, cost: 51, damage:90, fallTime:.7, duration:2, count:1, subtitle:'Voi bóng rơi xuống đầu đối thủ, gây 90 sát thương · trong lãnh địa mới nhấn chìm, khóa mọi thao tác 2 giây và nhìn qua bóng đen · có thể né trước khi voi đáp' },
    { id:'dark-domain', name:'U Minh Lĩnh Vực', kind:'attack', style:'domain', rank:'SS', sequence:[...'dfrzsq'],cooldown:45, cost: 65, damage:0, count:0, duration:30, subtitle:'Lãnh địa triệu hồi ngẫu nhiên một chó hoặc bò bóng mỗi 3 giây. Phân ảnh của lãnh địa có giới hạn riêng.' },
    { id:'dark-reflect', name:'U Ảnh Thuấn Di', kind:'defense', style:'shadowdive', rank:'A', sequence:[...'dfa'],cooldown:8, cost: 27, damage:0, count:0, duration:3, requiresDomain:true, subtitle:'Lặn dưới đất 3 giây, nhìn ra qua bóng đen mờ · miễn nhiễm tấn công, vẫn ngắm, né, kết ấn và thi triển' }
  ].map(s=>({...s,element:'dark',glyph:'闇',color:'#a48fd8',size:.36,speed:24,heal:0,shield:0,requiresDomain:!!s.requiresDomain}));
  const woodSpells=[
    {id:'wood-orb',name:'Bách Hoa Độc Vũ',kind:'attack',style:'flowerpoison',rank:'D',sequence:[...'fz'],cooldown:6,cost: 17,damage:30,count:0,requiresGarden:true,subtitle:'Miệng hoa nhả khói tím lan quanh cây trong 6 giây · vùng rộng 2–5 m theo cây · địch chỉ mất 5–15 máu/giây khi ở trong vùng'},
    {id:'wood-lance',name:'Vạn Đằng Phược Ấn',kind:'attack',style:'vinebind',rank:'B',sequence:[...'fzx'],cooldown:10,cost: 29,damage:18,count:1,controlDuration:2,requiresGarden:true,subtitle:'Dây leo từ vườn bò tới quấn đối thủ · 18–54 sát thương, trói 2–6 giây theo kích thước cây'},
    {id:'wood-volley',name:'Trúc Diệp Loạn Vũ',kind:'attack',style:'bamboostab',rank:'S',sequence:[...'fzvd'],cooldown:20,cost: 45,damage:75,count:12,requiresGarden:true,subtitle:'Các bụi tre rung lên, mọc cành lá phát sáng rồi phóng lá sắc thành 1–3 đợt về điểm ngắm · tổng 75–225 sát thương theo cây, có thể ngắm trượt và bị chắn'},
    {id:'wood-barrier',name:'Hồ Đào Cự Vệ',kind:'defense',style:'walnutarmor',rank:'A',sequence:[...'fza'],cooldown:13,cost: 19,damage:0,count:0,shield:90,duration:8,requiresGarden:true,subtitle:'Cần vườn cây để bọc giáp óc chó quanh bản thân, hấp thụ sát thương trong 8 giây.'},
    {id:'wood-reflect',name:'Vạn Mộc Sinh Giới',kind:'attack',style:'woodseed',rank:'SS',sequence:[...'fzrerd'],cooldown:75,cost: 45,damage:0,count:0,duration:75,growthTime:60,subtitle:'Gieo hoa độc, dây leo, tre và cây óc chó · lãnh địa tồn tại 75 giây · cây trưởng thành sau 60 giây'}
  ].map(s=>({...s,element:'wood',glyph:'木',color:'#9ed26c',heal:0,shield:s.shield||0}));
  const iceSpells=[
    {id:'ice-orb',name:'Tuyết táng',kind:'attack',style:'snowball',rank:'SS',sequence:[...'zx'],cooldown:45,cost: 15,damage:250,count:1,snowCost:35,speed:6.2,radius:4.8,subtitle:'Tiêu hao 35 tuyết · cầu tuyết bám mục tiêu, phá chiêu thức và xuyên mọi lớp phòng thủ mà không giảm sát thương · không bị phản lại · chạm đối thủ gây 250 sát thương rồi vỡ · tuyết vẫn tiếp tục rơi'},
    {id:'ice-lance',name:'Hàn Băng Phong Tỏa',kind:'attack',style:'icebind',rank:'B',sequence:[...'zxs'],cooldown:8,cost: 23,damage:0,count:1,size:.38,speed:27,controlDuration:3,subtitle:'Bắn tinh thể băng ngay lập tức · khóa di chuyển và kết ấn 3 giây, không gây sát thương'},
    {id:'ice-volley',name:'Huyễn Sương Vô Ảnh',kind:'defense',style:'icefog',rank:'S',sequence:[...'zxce'],cooldown:11,cost: 29,damage:0,count:0,duration:5,subtitle:'Phân thân nhận đòn thay · dịch chuyển trong sương và miễn sát thương 0,25 giây'},
    {id:'ice-barrier',name:'Bão Tuyết',kind:'defense',style:'blizzard',rank:'A',sequence:[...'zxv'],cooldown:12,cost: 19,damage:0,count:0,duration:8,snowMultiplier:2,requiresSnow:true,subtitle:'Cần đang gọi tuyết · tăng gấp đôi tốc độ tích tuyết trong 8 giây · tuyết rơi dày hơn, nhanh hơn và hơi chéo · không tạo tường chắn'},
    {id:'ice-reflect',name:'Thiên Địa Tuyết Táng',kind:'attack',style:'snowstorm',rank:'SS',sequence:[...'zxwqwq'],cooldown:75,cost: 45,damage:0,count:0,duration:75,snowTime:90,slowPerSnow:.005,subtitle:'Gọi tuyết trong 75 giây · tích 1 tuyết mỗi giây, tối đa 90 · mỗi tuyết làm chậm địch trong vùng 0,5%'}
  ].map(s=>({...s,element:'ice',glyph:'氷',color:'#a6edff',heal:0,shield:s.shield||0}));
  const spells = elements.flatMap(el => el.id === 'wood' ? woodSpells : el.id === 'ice' ? iceSpells : el.id === 'fire' ? fireSpells : el.id === 'water' ? waterSpells : el.id === 'lightning' ? lightningSpells : el.id === 'wind' ? windSpells : el.id === 'earth' ? earthSpells : el.id === 'light' ? lightSpells : el.id === 'dark' ? darkSpells : variants.map((v, i) => ({
    ...v, id: el.id + '-' + v.style, name: titles[el.id][i], element: el.id,
    glyph: el.glyph, color: el.color, speed: el.speed * (v.style === 'lance' ? 1.3 : 1),
    damage: Math.round(v.damage * el.power), sequence: [...el.prefix, ...v.suffix],
    shield: v.shield ? Math.round(v.shield * (el.id === 'earth' ? 1.2 : 1)) : 0,
    heal: v.kind === 'defense' && ['wood', 'light'].includes(el.id) ? 12 : 0
  })));
  const defaultLoadout = ['fire-volley', 'water-lance', 'lightning-volley', 'earth-barrier', 'ice-reflect'];
  const chakraRegen=5,cooldownByRank={D:4,C:8,B:10,A:12,S:20,SS:35};
  const elementalDurations={burn:6,static:8};
  for(const spell of spells)spell.cooldown=spell.cooldown??cooldownByRank[spell.rank]??6;
  for(const spell of spells){if(spell.element==='fire'&&spell.kind==='attack')spell.subtitle+=' • trúng máu tích 1 tầng bỏng/viên, tối đa 5, mỗi tầng '+elementalDurations.burn+' giây';if(spell.element==='lightning'&&spell.kind==='attack')spell.subtitle+=' • trúng máu tích 1 tĩnh điện, tối đa 3, mỗi điểm '+elementalDurations.static+' giây';}
  spells.find(s=>s.style==='ignite').ignitionDamages=[10,20,30,45,60];
  Object.assign(spells.find(s=>s.style==='discharge'),{stunDurations:[.5,1,2],magneticDurations:[3,5,7]});
  const balanceDefaults=JSON.parse(JSON.stringify(spells));
  // Edited by the local balance table. Kept inside the core for offline builds.
  const spellBalanceOverrides=/* spell-balance:start */{
  "dark-lance": {
    "cooldown": 5,
    "cost": 23
  },
  "dark-orb": {
    "cooldown": 3,
    "upgradeDamage": 14,
    "damage": 9,
    "cost": 20
  },
  "dark-volley": {
    "cost": 47,
    "duration": 1,
    "damage": 70
  },
  "fire-lance": {
    "cost": 45,
    "damage": 80,
    "sequence": [
      "q",
      "w",
      "d",
      "f",
      "a"
    ]
  },
  "fire-meteor": {
    "cost": 60,
    "damage": 120,
    "sequence": [
      "q",
      "w",
      "e",
      "r",
      "d",
      "f"
    ]
  },
  "water-barrier": {
    "damage": 7,
    "cooldown": 4,
    "cost": 16
  },
  "water-lance": {
    "damage": 15,
    "cost": 20,
    "controlDuration": 2
  },
  "water-tsunami": {
    "cost": 60,
    "damage": 75,
    "sequence": [
      "w",
      "e",
      "a",
      "f",
      "v",
      "c"
    ]
  },
  "water-volley": {
    "damage": 80,
    "controlDuration": 0.5,
    "sequence": [
      "w",
      "e",
      "a",
      "s",
      "d",
      "f"
    ],
    "cooldown": 30,
    "cost": 60
  },
  "fire-volley": {
    "damage": 8
  },
  "dark-reflect": {
    "cost": 21
  },
  "water-reflect": {
    "cost": 20,
    "shield": 70
  },
  "fire-reflect": {
    "shield": 70,
    "duration": 8,
    "cost": 20,
    "cooldown": 12
  },
  "fire-barrier": {
    "cost": 20,
    "ignitionDamages": [
      7,
      14,
      21,
      32,
      40
    ],
    "sequence": [
      "q",
      "w",
      "v"
    ]
  },
  "lightning-reflect": {
    "cooldown": 12,
    "duration": 6,
    "cost": 20
  },
  "lightning-barrier": {
    "stunDurations": [
      1,
      2,
      3
    ],
    "magneticDurations": [
      5,
      7,
      9
    ],
    "cost": 20
  },
  "lightning-lance": {
    "damage": 24
  },
  "lightning-volley": {
    "damage": 55,
    "cost": 45,
    "sequence": [
      "e",
      "r",
      "z",
      "x",
      "f"
    ]
  },
  "lightning-thunder": {
    "cost": 60,
    "damage": 25,
    "sequence": [
      "e",
      "r",
      "s",
      "d",
      "f",
      "z"
    ]
  },
  "wind-volley": {
    "cost": 30,
    "damage": 60,
    "cooldown": 15,
    "sequence": [
      "r",
      "a",
      "x",
      "v"
    ]
  },
  "wind-lance": {
    "cost": 30,
    "cooldown": 15,
    "damage": 60
  },
  "wind-barrier": {
    "cooldown": 12,
    "duration": 5,
    "shield": 0,
    "cost": 20,
    "sequence": [
      "r",
      "a",
      "v"
    ]
  },
  "wind-reflect": {
    "duration": 7,
    "cost": 55,
    "sequence": [
      "r",
      "a",
      "s",
      "d",
      "f",
      "z"
    ]
  },
  "wood-orb": {
    "cooldown": 5,
    "damage": 18
  },
  "wood-volley": {
    "damage": 45,
    "cooldown": 22,
    "cost": 50,
    "sequence": [
      "f",
      "z",
      "w",
      "e"
    ]
  },
  "wood-lance": {
    "cost": 20
  },
  "wood-barrier": {
    "cooldown": 12,
    "shield": 25,
    "cost": 20,
    "sequence": [
      "f",
      "z",
      "s"
    ]
  },
  "ice-lance": {
    "cost": 20,
    "controlDuration": 2,
    "sequence": [
      "z",
      "x",
      "d"
    ]
  },
  "ice-reflect": {
    "sequence": [
      "z",
      "x",
      "d",
      "f",
      "e",
      "r"
    ]
  },
  "wood-reflect": {
    "cost": 50,
    "sequence": [
      "f",
      "z",
      "s",
      "d",
      "w",
      "e"
    ]
  },
  "ice-volley": {
    "cooldown": 12,
    "duration": 6,
    "cost": 20,
    "sequence": [
      "z",
      "x",
      "c",
      "f"
    ]
  },
  "ice-barrier": {
    "cost": 40,
    "duration": 6
  },
  "light-reflect": {
    "duration": 3,
    "cooldown": 10,
    "shield": 80,
    "cost": 20
  },
  "light-orb": {
    "damage": 25,
    "cost": 15
  },
  "light-barrier": {
    "cost": 20,
    "sequence": [
      "s",
      "d",
      "f"
    ],
    "cooldown": 10
  },
  "light-lance": {
    "cooldown": 35,
    "cost": 50,
    "sequence": [
      "s",
      "d",
      "a",
      "f",
      "x",
      "c"
    ]
  },
  "light-volley": {
    "cost": 60,
    "damage": 120,
    "sequence": [
      "s",
      "d",
      "v",
      "a",
      "r",
      "e"
    ]
  },
  "earth-orb": {
    "damage": 24,
    "cost": 15
  },
  "earth-lance": {
    "cooldown": 20,
    "cost": 25,
    "damage": 36
  },
  "earth-reflect": {
    "cost": 60,
    "cooldown": 35,
    "fallDamage": 45,
    "captureDamage": 45,
    "holdTime": 2,
    "sequence": [
      "a",
      "s",
      "c",
      "v",
      "w",
      "e"
    ]
  },
  "earth-volley": {
    "cost": 45,
    "cooldown": 20,
    "damage": 18,
    "sequence": [
      "a",
      "s",
      "d",
      "v"
    ]
  },
  "earth-barrier": {
    "shield": 80,
    "cost": 21,
    "duration": 8,
    "cooldown": 13,
    "sequence": [
      "a",
      "s",
      "c"
    ]
  },
  "ice-orb": {
    "cost": 52,
    "cooldown": 20,
    "damage": 160
  },
  "wind-orb": {
    "cost": 15
  },
  "dark-domain": {
    "sequence": [
      "d",
      "f",
      "x",
      "a",
      "s",
      "e"
    ]
  }
}/* spell-balance:end */;
  for(const spell of spells){
    const override=spellBalanceOverrides[spell.id];if(!override||!Object.keys(override).length)continue;
    Object.assign(spell,override);
    if(Object.hasOwn(override,'damage'))spell.baseDamage=spell.damage;
    if(spell.style==='earthgravity')spell.damage=spell.captureDamage+spell.fallDamage;
    if(spell.style==='waterbubbles'&&Object.hasOwn(override,'duration'))spell.detonationInterval=spell.duration/spell.count;
    spell.balanceEdited=true;
    const info=['MANA '+spell.cost,'CD '+spell.cooldown+'s'];
    if(spell.ignitionDamages)info.push('DMG '+spell.ignitionDamages.join(' / '));
    else if(spell.style==='earthgravity')info.push('DMG '+spell.captureDamage+' + '+spell.fallDamage);
    else if(spell.damage>0)info.push('DMG '+spell.damage+(spell.count>1&&!['aircombo','bamboostab','shadowclone'].includes(spell.style)?' × '+spell.count:''));
    if(spell.upgradeDamage)info.push('DMG BULL '+spell.upgradeDamage);
    if(spell.shield>0)info.push('HP '+spell.shield);
    const control=spell.controlDuration??(['aircombo','shadowbind'].includes(spell.style)?spell.duration:spell.style==='earthgravity'?spell.holdTime:undefined);
    if(control!==undefined)info.push('CC '+control+'s');
    if(spell.stunDurations)info.push('CC '+spell.stunDurations.join(' / ')+'s');
    if(spell.magneticDurations)info.push('MAG '+spell.magneticDurations.join(' / ')+'s');
    if(spell.duration!==undefined)info.push('TIME '+spell.duration+'s');
    if(spell.growthTime)info.push('GROW '+spell.growthTime+'s');
    if(spell.snowTime)info.push('SNOW '+spell.snowTime+'s');
    if(spell.snowCost)info.push('SNOW -'+spell.snowCost);
    if(spell.snowMultiplier)info.push('SNOW * '+spell.snowMultiplier);
    if(spell.amplification)info.push('DMG * '+spell.amplification);
    if(spell.slowFactor!==undefined)info.push('SPEED * '+spell.slowFactor);
    spell.balanceSummary=info.join(' · ');spell.subtitle=spell.balanceSummary;
  }
  const shuriken={name:'Phi tiêu',damage:2,speed:72,size:.075,interval:.45,energy:true};
  function validateLoadout(ids) {
    if (!Array.isArray(ids) || ids.length < 1 || ids.length > 5) return { ok: false, reason: 'Chọn từ 1 đến 5 chiêu.' };
    if (new Set(ids).size !== ids.length || ids.some(id => !spells.some(s => s.id === id))) return { ok: false, reason: 'Bộ chiêu không hợp lệ hoặc bị trùng.' };
    const attack = ids.filter(id => spells.find(s => s.id === id).kind === 'attack').length, defense = ids.length - attack;
    return { ok: true, attack, defense };
  }
  class GameRules {
    constructor(ids = defaultLoadout,options={}) {
      this.maxChakra=Number.isFinite(options.maxChakra)&&options.maxChakra>=100?options.maxChakra:100;
      this.chakraRegen=Number.isFinite(options.chakraRegen)&&options.chakraRegen>=0?options.chakraRegen:chakraRegen;
      this.cooldownOverrides=options.cooldownOverrides||{};this.allowEmptyLoadout=!!options.allowEmptyLoadout;
      this.sequence = []; this.chakra = this.maxChakra; this.time = 0; this.lastSeal = -Infinity; this.cooldown = 0; this.casts = 0;this.usedOnce=new Set();
      this.cooldowns={};this.shurikenCooldown=0;this.shurikenThrows=0;
      const result = this.setLoadout(ids);
      if (!result.ok) throw new RangeError(result.reason);
    }
    setLoadout(ids) {
      const result = this.allowEmptyLoadout&&Array.isArray(ids)&&ids.length===0?{ok:true,attack:0,defense:0}:validateLoadout(ids);
      if (!result.ok) return result;
      this.loadout = [...ids]; this.spells = ids.map(id => {const spell=spells.find(s => s.id === id),override=this.cooldownOverrides[id];return Number.isFinite(override)&&override>0&&override<spell.cooldown?{...spell,cooldown:override}:spell;}); this.clear(); return result;
    }
    tick(dt) {
      this.time += dt; this.chakra = Math.min(this.maxChakra, this.chakra + dt * this.chakraRegen); this.cooldown = Math.max(0, this.cooldown - dt);this.shurikenCooldown=Math.max(0,this.shurikenCooldown-dt);
      if(this.shurikenCooldown<1e-7)this.shurikenCooldown=0;
      for(const id of Object.keys(this.cooldowns)){this.cooldowns[id]=Math.max(0,this.cooldowns[id]-dt);if(this.cooldowns[id]<1e-7)delete this.cooldowns[id];}
    }
    ready() { return this.spells.find(s => s.sequence.join('') === this.sequence.join('')); }
    seal(key) {
      if (!keys.includes(key)) return null;
      this.lastSeal = this.time; this.sequence.push(key);
      const valid = this.spells.some(s => s.sequence.slice(0, this.sequence.length).join('') === this.sequence.join(''));
      if (!valid) this.sequence = this.spells.some(s => s.sequence[0] === key) ? [key] : [];
      return { valid, ready: this.ready() };
    }
    clear() { this.sequence = []; }
    remaining(id){return this.cooldowns[id]||0;}
    throwShuriken({allowReady=false}={}){
      if(!allowReady&&this.ready())return {ok:false,reason:'spellReady'};
      if(this.shurikenCooldown>1e-7)return {ok:false,reason:'shurikenCooldown'};
      this.shurikenCooldown=shuriken.interval;this.shurikenThrows++;return {ok:true,weapon:shuriken};
    }
    cast(context = {}) {
      const spell = this.ready();
      if (!spell) return { ok: false, reason: 'sequence' };
      if(spell.oncePerMatch&&this.usedOnce.has(spell.id))return {ok:false,reason:'once'};
      if(this.remaining(spell.id)>1e-7)return {ok:false,reason:'spellCooldown',remaining:this.remaining(spell.id)};
      if(spell.requiresSnowFull&&!context.snowFull)return {ok:false,reason:'snow'};
      if(spell.requiresSnow&&!context.snowActive)return {ok:false,reason:'snowActive'};
      if(spell.snowCost&&(context.snowAmount||0)+1e-6<spell.snowCost)return {ok:false,reason:'snowCost'};
      if(spell.requiresGarden&&!context.woodGarden)return {ok:false,reason:'garden'};
      if (spell.requiresDomain && !context.darkDomain) return { ok: false, reason: 'domain' };
      if (spell.requiresClones && !context.shadowClones) return { ok:false, reason:'clones' };
      if (spell.requiresAirborne && !context.windAirborne) return {ok:false,reason:'airborne'};
      if (spell.requiresCrater && !context.earthCrater) return {ok:false,reason:'crater'};
      if (spell.requiresBurn && !context.burnStacks) return {ok:false,reason:'burn'};
      if (spell.requiresStatic && !context.staticStacks) return {ok:false,reason:'static'};
      if (spell.style==='shadowclone' && context.shadowCloneCount>=spell.maxClones) return {ok:false,reason:'cloneLimit'};
      if (this.cooldown > 0) return { ok: false, reason: 'cooldown' };
      if (this.chakra < spell.cost) return { ok: false, reason: 'chakra' };
      this.chakra -= spell.cost; this.cooldown = 1;this.cooldowns[spell.id]=spell.cooldown; this.casts++;if(spell.oncePerMatch)this.usedOnce.add(spell.id); this.clear(); return { ok: true, spell };
    }
  }
  class Fighter {
    constructor(maxHp = 300) { this.maxHp = maxHp; this.hp = maxHp; this.shield = 0; this.shieldTime = 0; this.reflect = 0; this.waterControlTime = 0; this.darkControlTime=0; this.windControlTime=0; this.carryControlTime=0; this.earthControlTime=0;this.iceControlTime=0;this.woodControlTime=0;this.lightControlTime=0; this.invulnerableTime=0; this.color = '#ffffff'; this.defenseElement = ''; this.burns=[];this.staticCharges=[];this.lightningControlTime=0;this.boatControlTime=0;this.magneticTime=0;this.magneticDelay=0;this.ignitionTime=0;this.ignitionLevel=0; }
    get controlTime(){return Math.max(this.carryControlTime,this.waterControlTime,this.darkControlTime,this.windControlTime,this.earthControlTime,this.iceControlTime||0,this.woodControlTime||0,this.lightningControlTime,this.boatControlTime,this.lightControlTime||0);}
    set controlTime(value){this.waterControlTime=value;}
    get staticStacks(){return this.staticCharges.length;}
    get controlSource(){if(this.carryControlTime>0)return 'Thiên Ưng Trảo';if(this.snowBuried)return 'Tuyết táng';if(this.lightControlTime>0&&this.lightControlTime>=this.controlTime)return 'Kính Giới Phản Quang';if(this.lightningControlTime>0&&this.lightningControlTime>=this.controlTime)return 'Lôi Mạch Tê Liệt';if(this.boatControlTime>0&&this.boatControlTime>=this.controlTime)return 'Thiên Chu Trấn Hải';if(this.woodControlTime>0&&this.woodControlTime>=Math.max(this.waterControlTime,this.darkControlTime,this.windControlTime,this.earthControlTime,this.iceControlTime))return 'Vạn Đằng Phược Ấn';return this.iceControlTime>0&&this.iceControlTime>=Math.max(this.waterControlTime,this.darkControlTime,this.windControlTime,this.earthControlTime)?'Hàn Băng Phong Tỏa':this.earthControlTime>0&&this.earthControlTime>=Math.max(this.waterControlTime,this.darkControlTime,this.windControlTime)?'Địa Bộc Thiên Tinh':this.windControlTime>0&&this.windControlTime>=Math.max(this.waterControlTime,this.darkControlTime)?'Cuồng Phong Toàn Vũ':this.darkControlTime>0&&this.darkControlTime>=this.waterControlTime?'U Ảnh Huyễn Tượng':'Huyền Thủy Lao Lung';}
    get magneticActive(){return this.magneticTime>1e-7&&this.magneticDelay<=1e-7;}
    tick(dt) {
      this.burns=this.burns.map(t=>t-dt).filter(t=>t>1e-7);
      this.staticCharges=this.staticCharges.map(t=>t-dt).filter(t=>t>1e-7);
      const magneticDt=Math.max(0,dt-this.magneticDelay);this.magneticDelay=Math.max(0,this.magneticDelay-dt);this.magneticTime=Math.max(0,this.magneticTime-magneticDt);
      for(const key of ['lightControlTime','lightningControlTime','boatControlTime','ignitionTime','woodControlTime','iceControlTime','waterControlTime','darkControlTime','windControlTime','carryControlTime','earthControlTime','invulnerableTime','shieldTime']){this[key]=Math.max(0,(this[key]||0)-dt);if(this[key]<1e-7)this[key]=0;}
      if(!this.ignitionTime)this.ignitionLevel=0;
      if (!this.shieldTime) { this.shield = 0; this.reflect = 0; }
    }
    applyElementHit(element,result,style){
      if(!result||!(result.damage>0)||result.immune||result.reflected)return;
      if(element==='fire'&&style!=='ignite'){
        // At the cap, a fresh hit replaces only the oldest individual layer.
        if(this.burns.length>=5)this.burns.shift();this.burns.push(elementalDurations.burn);
      }
      if(element==='lightning'&&style!=='discharge'){
        if(this.staticCharges.length>=3)this.staticCharges.shift();this.staticCharges.push(elementalDurations.static);
      }
    }
    ignite(){
      if(!this.burns.length||this.invulnerableTime>0||this.lightningBird)return null;
      const stacks=this.burns.length;this.burns=[];this.ignitionLevel=stacks;this.ignitionTime=1.1;
      return {stacks,damage:spells.find(s=>s.style==='ignite').ignitionDamages[stacks-1]};
    }
    discharge(){
      if(!this.staticStacks||this.invulnerableTime>0||this.lightningBird)return null;
      const spell=spells.find(s=>s.style==='discharge'),stacks=this.staticStacks,stun=spell.stunDurations[stacks-1],magnetic=spell.magneticDurations[stacks-1];this.staticCharges=[];
      this.lightningControlTime=Math.max(this.lightningControlTime,stun);this.magneticDelay=stun;this.magneticTime=magnetic;
      return {stacks,stun,magnetic};
    }
    elementalState(){return {burnStacks:this.burns.length,burnTimes:[...this.burns],staticStacks:this.staticStacks,staticTimes:[...this.staticCharges],lightningControlTime:this.lightningControlTime,boatControlTime:this.boatControlTime,magneticTime:this.magneticTime,magneticDelay:this.magneticDelay,magneticActive:this.magneticActive,ignitionTime:this.ignitionTime,ignitionLevel:this.ignitionLevel};}
    defend(spell) { this.shield = spell.shield; this.shieldTime = spell.duration; this.reflect = spell.style === 'reflect' ? 1 : 0; this.color = spell.color; this.defenseElement = spell.element; this.hp = Math.min(this.maxHp, this.hp + spell.heal); }
    receive(damage, reflected = false, ignoreShield=false, element=null, armorReduction=0) {
      if(this.invulnerableTime>0||this.lightningBird)return {damage:0,absorbed:0,reflected:false,restored:false,immune:true};
      if (this.reflect && !reflected) { this.reflect--; return { damage: 0, reflected: true }; }
      const resistance=Math.max(0,Math.min(.8,Number(this.resistances?.[element])||0))*(1-Math.max(0,Math.min(1,armorReduction)));damage=Math.max(0,damage)*(1-resistance)*(this.incomingElementMultipliers?.[element]??1);
      if(this.windWard)damage*=.75;
      const absorbed = ignoreShield?0:Math.min(this.shield, damage); this.shield -= absorbed;
      if(absorbed>0&&this.shield<=1e-7){this.shield=0;this.shieldTime=0;this.reflect=0;}
      const remaining = Math.max(0, damage - absorbed);
      if (remaining > 0 && this.hp > 0 && this.mistSubstitution?.(remaining)) {
        this.invulnerableTime = .25;
        return {damage:0,absorbed,reflected:false,restored:false,immune:true,substituted:true,decoyDamage:remaining};
      }
      const actual = Math.min(this.hp, remaining); this.hp -= actual;
      const defeated = this.hp <= 0, restored = defeated && this.autoRestore !== false;
      if (restored) this.hp = this.maxHp;
      if(actual>0)this.onDamage?.(actual);
      return { damage: actual, absorbed, reflected: false, restored, defeated };
    }
  }
  // A downward aiming ray selects the ground, clamped to a circular six-metre reach.
  function lightBlinkTarget(position,direction,range=6){
    if(direction[1]>=-.025)return null;
    const time=-position[1]/direction[1],dx=direction[0]*time,dz=direction[2]*time,distance=Math.hypot(dx,dz);
    if(!Number.isFinite(distance)||distance<.15)return null;
    const scale=Math.min(1,range/distance),x=Math.max(-6,Math.min(6,position[0]+dx*scale)),z=Math.max(-32,Math.min(12,position[2]+dz*scale));
    if(Math.hypot(x-position[0],z-position[2])<.15)return null;
    return [x,position[1],z];
  }
  // Swept plane intersection prevents fast projectiles from passing through a wall.
  function intersectFireWall(start, end, wall, padding = 0) {
    const side = p => (p[0] - wall.p[0]) * wall.normal[0] + (p[2] - wall.p[2]) * wall.normal[2];
    const startSide = side(start), endSide = side(end);
    const a = Math.abs(startSide) < 1e-8 ? 0 : startSide, b = Math.abs(endSide) < 1e-8 ? 0 : endSide;
    padding=Math.max(0,padding);
    let t;
    if(padding>0){
      if(Math.abs(a-b)<1e-8){if(Math.abs(a)>padding)return null;t=0;}
      else{const first=(a-padding)/(a-b),last=(a+padding)/(a-b);t=Math.max(0,Math.min(first,last));if(t>1||Math.max(first,last)<0)return null;}
    }else{if(a*b>0||Math.abs(a-b)<1e-8)return null;t=a/(a-b);}
    const point = start.map((v, i) => v + (end[i] - v) * t);
    const across = (point[0] - wall.p[0]) * -wall.normal[2] + (point[2] - wall.p[2]) * wall.normal[0];
    if (wall.radius) return Math.hypot(across, point[1] - wall.p[1]) <= wall.radius+padding ? point : null;
    const bottom=wall.p[1]||0;
    return Math.abs(across) <= wall.width / 2+padding && point[1] >= bottom-padding && point[1] <= bottom+wall.height+padding ? point : null;
  }
  // Sweep in the wave's frame to catch crossing projectiles, regardless of their speed or owner.
  function intersectsWave(start, end, waveStart, waveEnd, normal, width, height, padding = 0, depth = 2.4) {
    const local = (p, w) => [(p[0] - w[0]) * -normal[2] + (p[2] - w[2]) * normal[0], p[1], (p[0] - w[0]) * normal[0] + (p[2] - w[2]) * normal[2]];
    const a = local(start, waveStart), b = local(end, waveEnd);
    const low = [-width / 2 - padding, -padding, -depth / 2 - padding], high = [width / 2 + padding, height + padding, depth / 2 + padding];
    let enter = 0, leave = 1;
    for (let i = 0; i < 3; i++) {
      const d = b[i] - a[i];
      if (Math.abs(d) < 1e-8) { if (a[i] < low[i] || a[i] > high[i]) return false; continue; }
      const t1 = (low[i] - a[i]) / d, t2 = (high[i] - a[i]) / d;
      enter = Math.max(enter, Math.min(t1, t2)); leave = Math.min(leave, Math.max(t1, t2));
      if (enter > leave) return false;
    }
    return true;
  }
  function meteorTarget(pos, dir) {
    const distance = dir[1] < -.025 ? Math.min(55, Math.max(6, -pos[1] / dir[1])) : 31;
    return [pos[0] + dir[0] * distance, .08, pos[2] + dir[2] * distance];
  }
  // Integrate travel across field boundaries, including a fast shot entering and
  // leaving a field in one frame. Velocity stays intact, so exiting restores it.
  function projectileTimeStep(start, velocity, dt, owner, fields) {
    if(dt<=0)return { travelTime: 0, slowFactor: 1 };
    const horizon=dt*(fields.some(f=>f.owner===owner&&f.haste>1)?1.25:1);
    const delta=velocity.map(v=>v*horizon),intervals=[];
    for(const f of fields) {
      if(f.life<=0||f.owner===owner&&!f.haste)continue;
      const x=start[0]-f.p[0],z=start[2]-f.p[2],a=delta[0]**2+delta[2]**2;
      let enter=0,leave=1;
      if(a<1e-12){if(x*x+z*z>f.radius*f.radius)continue;}
      else {
        const b=2*(x*delta[0]+z*delta[2]),c=x*x+z*z-f.radius*f.radius,disc=b*b-4*a*c;
        if(disc<0)continue;
        enter=Math.max(enter,(-b-Math.sqrt(disc))/(2*a));leave=Math.min(leave,(-b+Math.sqrt(disc))/(2*a));
      }
      const low=f.p[1],high=low+f.height;
      if(Math.abs(delta[1])<1e-12){if(start[1]<low||start[1]>high)continue;}
      else {
        const t1=(low-start[1])/delta[1],t2=(high-start[1])/delta[1];
        enter=Math.max(enter,Math.min(t1,t2));leave=Math.min(leave,Math.max(t1,t2));
      }
      if(enter<leave)intervals.push({enter:enter*horizon,leave:leave*horizon,factor:f.owner===owner?f.haste:f.slowFactor});
    }
    const events=[0,horizon,...intervals.flatMap(i=>[i.enter,i.leave])].sort((a,b)=>a-b);
    let remaining=dt,travelTime=0;
    for(let i=1;i<events.length&&remaining>0;i++) {
      const a=events[i-1],b=events[i],mid=(a+b)/2;
      const active=intervals.filter(v=>mid>=v.enter&&mid<=v.leave);
      const factor=active.length?Math.min(...active.map(v=>v.factor)):1;
      const travel=Math.min(b-a,remaining*factor);travelTime+=travel;remaining-=travel/factor;
    }
    return { travelTime, slowFactor: travelTime/dt };
  }
  root.SealGameCore = { keys, elements, spells, balanceDefaults, spellBalanceOverrides, defaultLoadout, validateLoadout, GameRules, Fighter, chakraRegen, cooldownByRank, elementalDurations, shuriken, intersectFireWall, intersectsWave, meteorTarget, projectileTimeStep };
})(globalThis);
