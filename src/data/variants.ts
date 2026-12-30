import type { FurnitureCatalogItem } from '../types/game';
import type { Ratings } from './quality';

/**
 * More models of the things everybody has. A variant takes the place, size and use of its base
 * (`catalogId` of the placed piece stays the base), but has its own look, price and quality.
 */
export interface Variant {
  id: string;
  base: string;
  name: string;
  price: number;
  swatches: string[];
  about: string;
  ratings: Ratings;
}

const WOOD = ['#b8844c', '#5c3a21', '#f1f5f9', '#d6b48a', '#334155'];
const CLOTH = ['#94a3b8', '#d4a373', '#2f6f5e', '#5b8db8', '#7f2f39', '#f1ede3'];
const VELVET = ['#2f6f5e', '#7f2f39', '#3b4a7a', '#c08497', '#d4a94e', '#475569'];
const LEATHER = ['#7a4a2b', '#3b2a20', '#1f2937', '#b5835a', '#f1ede3'];
const STEEL = ['#cbd5e1', '#1f2937', '#f8fafc', '#94a3b8'];
const OAKS = ['#b98549', '#8a5a34', '#d6b48a', '#5c3a21', '#ece2d0'];
/** The main colour of the pattern */
const ETHNO = ['#b5532f', '#7f2f39', '#2f6f5e', '#3b5a80', '#8a5a34'];
const LINEN = ['#ece2d0', '#d9b99a', '#b5654d', '#8f9a86', '#7d94a8'];
const CLAYS = ['#b3603c', '#d9a78f', '#ece2d0', '#8f9a86'];

const v = (id: string, base: string, name: string, price: number, swatches: string[], about: string, ratings: Ratings): Variant => ({ id, base, name, price, swatches, about, ratings });

export const VARIANTS: Variant[] = [
  // ---- Single beds ----
  v('bed_s_cot', 'bed_single', 'Розкладачка', 160, ['#94a3b8', '#7c9a7e', '#d4a373'], 'Складне ліжко на перший час. Спина його запам’ятає.', { sleep: 3, comfort: 2 }),
  v('bed_s_iron', 'bed_single', 'Коване ліжко', 460, ['#f1ede3', '#5b8db8', '#c08497', '#2f6f5e'], 'Чорний метал і м’яка ковдра.', { sleep: 5, comfort: 5, decor: 1 }),
  v('bed_s_storage', 'bed_single', 'Ліжко з шухлядами', 590, ['#7c9a7e', '#5b8db8', '#d4a373', '#94a3b8'], 'Під матрацом ховаються великі шухляди.', { sleep: 6, comfort: 5 }),
  v('bed_s_ortho', 'bed_single', 'Ортопедичне ліжко', 890, CLOTH, 'М’яка оббивка й матрац, що підлаштовується під спину.', { sleep: 8, comfort: 8 }),
  v('bed_s_royal', 'bed_single', 'Ліжко з балдахіном «Казка»', 1390, VELVET, 'Легкі завіси, золоті кінчики й найкращий матрац.', { sleep: 10, comfort: 9, decor: 3 }),
  // ---- Double beds ----
  v('bed_d_pallet', 'bed_double', 'Ліжко «Лофт»', 420, ['#94a3b8', '#475569', '#b5654d', '#f1ede3'], 'Низьке ліжко з палет.', { sleep: 4, comfort: 4 }),
  v('bed_d_scandi', 'bed_double', 'Ліжко «Скандинавія»', 720, ['#f1ede3', '#7c9a7e', '#94a3b8', '#5b8db8'], 'Світле дерево й узголів’я з рейок.', { sleep: 7, comfort: 6 }),
  v('bed_d_canopy', 'bed_double', 'Ліжко з балдахіном', 1190, VELVET, 'Чотири стовпчики та легкі завіси.', { sleep: 9, comfort: 8, decor: 4 }),
  v('bed_d_cloud', 'bed_double', 'Ліжко «Хмаринка»', 1690, CLOTH, 'Широке м’яке ліжко з підсвіткою: засинають за хвилину.', { sleep: 10, comfort: 10, decor: 2 }),
  // ---- Children's beds ----
  v('bed_c_cloud', 'bed_child', 'Ліжечко-хмаринка', 520, ['#93c5fd', '#fda4af', '#c4b5fd', '#fde68a'], 'Пухнаста хмарка із зірочками над подушкою.', { sleep: 7, comfort: 7 }),
  v('bed_c_car', 'bed_child', 'Ліжко-машинка', 640, ['#dc2626', '#2563eb', '#f59e0b', '#16a34a'], 'Справжні колеса й фари. Їде просто в сон.', { sleep: 8, comfort: 7, fun: 5 }),
  // ---- Sofas ----
  v('sofa_plain', 'sofa_modern', 'Диван «Простий»', 220, CLOTH, 'Недорогий диван із дерев’яними підлокітниками.', { comfort: 3, sleep: 2 }),
  v('sofa_scandi', 'sofa_modern', 'Диван «Осло»', 560, CLOTH, 'Високі ніжки, рівні лінії.', { comfort: 6, sleep: 4 }),
  v('sofa_chester', 'sofa_modern', 'Шкіряний диван «Лорд»', 890, LEATHER, 'Стьобана шкіра та круглі підлокітники.', { comfort: 8, sleep: 5, decor: 2 }),
  v('sofa_cloud', 'sofa_modern', 'Диван «Зефір»', 1350, VELVET, 'Такий м’який, що з нього не хочеться вставати.', { comfort: 10, sleep: 8 }),
  v('sofa_corner_lux', 'sofa_lshape', 'Кутовий диван «Панорама»', 1450, CLOTH, 'Глибокі подушки, підголівники та м’яка підсвітка.', { comfort: 10, sleep: 7 }),
  v('loveseat_rattan', 'loveseat', 'Ротанговий диванчик', 290, ['#f1ede3', '#7c9a7e', '#5b8db8', '#d4a373'], 'Плетений, легкий: і для вітальні, і для тераси.', { comfort: 4, sleep: 2, decor: 2 }),
  v('loveseat_velvet', 'loveseat', 'Оксамитовий диванчик', 620, VELVET, 'Спинка-мушля й золоті ніжки.', { comfort: 7, sleep: 4, decor: 3 }),
  // ---- Armchairs ----
  v('arm_rocker', 'armchair_classic', 'Крісло-качалка', 330, CLOTH, 'Дерев’яні полози й теплий плед.', { comfort: 6, fun: 3 }),
  v('arm_wing', 'armchair_classic', 'Крісло з «вухами»', 440, VELVET, 'Висока спинка береже від протягів.', { comfort: 7, decor: 2 }),
  v('arm_egg', 'armchair_classic', 'Крісло «Яйце»', 590, ['#f97316', '#f1f5f9', '#1f2937', '#2f6f5e'], 'М’яка шкаралупа, у якій зручно читати.', { comfort: 8, decor: 3 }),
  v('arm_baron', 'armchair_classic', 'Шкіряне крісло «Барон»', 780, LEATHER, 'Глибоке, важке й дуже зручне.', { comfort: 10, decor: 2 }),
  // ---- Dining chairs ----
  v('chair_stool', 'dining_chair', 'Табурет', 20, WOOD, 'Проста табуретка: стане будь-де.', { comfort: 2 }),
  v('chair_shell', 'dining_chair', 'Стілець-мушля', 80, ['#f1f5f9', '#facc15', '#2f6f5e', '#94a3b8', '#e07a5f'], 'Гнута спинка на дерев’яних ніжках.', { comfort: 4 }),
  v('chair_metal', 'dining_chair', 'Металевий стілець', 70, ['#475569', '#b5654d', '#2f6f5e', '#f1f5f9'], 'Для кухні в стилі лофт або для тераси.', { comfort: 3 }),
  v('chair_scandi', 'dining_chair', 'Стілець «Осло»', 120, WOOD, 'Кругла спинка та плетене сидіння.', { comfort: 5 }),
  v('chair_velvet', 'dining_chair', 'М’який стілець «Оксамит»', 210, VELVET, 'М’яка спинка обіймає, ніжки блищать.', { comfort: 7, decor: 1 }),
  v('chair_royal', 'dining_chair', 'Крісло до столу «Палац»', 340, VELVET, 'Підлокітники, висока спинка й різьблена рама.', { comfort: 9, decor: 2 }),
  v('stool_wood', 'bar_stool', 'Дерев’яний барний стілець', 60, WOOD, 'Чотири міцні ніжки й поперечка для ніг.', { comfort: 3 }),
  v('stool_velvet', 'bar_stool', 'Барний стілець «Оксамит»', 160, VELVET, 'М’яке сидіння зі спинкою.', { comfort: 6, decor: 1 }),
  // ---- Coffee tables and nightstands ----
  v('coffee_glass', 'coffee_table', 'Скляний столик', 190, ['#d4a94e', '#1f2937', '#cbd5e1'], 'Круглий столик на тонкій рамі.', { decor: 3 }),
  v('coffee_stump', 'coffee_table', 'Столик із зрізу дерева', 130, ['#b8844c', '#8a5a34', '#d6b48a'], 'Кільця показують, скільки йому років.', { decor: 3 }),
  v('coffee_marble', 'coffee_table', 'Мармуровий столик', 420, ['#f1f5f9', '#334155', '#dcd3c4'], 'Важка стільниця й золота основа.', { decor: 5 }),
  v('night_scandi', 'nightstand_simple', 'Тумбочка «Осло»', 95, WOOD, 'Відкрита полиця та високі ніжки.', { decor: 2 }),
  v('night_round', 'nightstand_simple', 'Кругла тумбочка', 160, VELVET, 'Рифлені боки й золотий обідок.', { decor: 3 }),
  // ---- Wardrobes and chests ----
  v('wardrobe_white', 'wardrobe_oak', 'Біла шафа з карнизом', 340, ['#f8fafc', '#d6e4dc', '#e2d4be', '#5b8db8'], 'Класичні дверцята з рамками.', { comfort: 5 }),
  v('wardrobe_mirror', 'wardrobe_oak', 'Дзеркальна шафа', 760, ['#334155', '#b8844c', '#f1f5f9'], 'Розсувні двері-дзеркала й підсвітка.', { comfort: 8, decor: 2 }),
  v('chest_retro', 'dresser_chest', 'Комод «Ретро»', 280, ['#b8703c', '#5c3a21', '#f1f5f9', '#2f6f5e'], 'Косі ніжки, латунні ручки.', { decor: 4 }),
  // ---- Kitchen ----
  v('fridge_plain', 'fridge_smart', 'Холодильник «Простий»', 260, ['#f8fafc', '#cbd5e1'], 'Холодить. І на тому дякую.', { fresh: 3, hunger: 4 }),
  v('fridge_retro', 'fridge_smart', 'Ретрохолодильник', 590, ['#7fb7a6', '#d9534f', '#f1e3b5', '#5b8db8', '#1f2937'], 'Округлий, яскравий, із хромованою ручкою.', { fresh: 7, hunger: 5, decor: 3 }),
  v('fridge_french', 'fridge_smart', 'Двостулковий холодильник', 980, STEEL, 'Дві дверцята, льодогенератор і велика морозилка.', { fresh: 9, hunger: 7 }),
  v('fridge_glass', 'fridge_smart', 'Холодильник «Шеф»', 1490, ['#1f2937', '#cbd5e1', '#f8fafc'], 'Скляні двері: усе свіже видно одразу.', { fresh: 10, hunger: 9 }),
  v('stove_plain', 'kitchen_stove', 'Плита «Проста»', 280, ['#f8fafc', '#e2d4be'], 'Чотири конфорки. За кашею краще наглядати.', { cook: 3 }),
  v('stove_retro', 'kitchen_stove', 'Ретроплита', 690, ['#7fb7a6', '#d9534f', '#f1e3b5', '#1f2937'], 'Дві духовки й латунні ручки.', { cook: 7, decor: 3 }),
  v('stove_glass', 'kitchen_stove', 'Індукційна плита', 940, ['#1f2937', '#f1f5f9', '#b8844c'], 'Гріє миттєво, а сама лишається холодною.', { cook: 8 }),
  v('stove_chef', 'kitchen_stove', 'Плита «Шеф» із витяжкою', 1580, STEEL, 'Шість конфорок і витяжка, як у ресторані.', { cook: 10 }),
  // ---- Bathroom ----
  v('shower_plain', 'shower_cabin', 'Душ із фіранкою', 210, ['#e2f0f5', '#fde68a', '#fda4af', '#a7f3d0'], 'Піддон, лійка й весела фіранка.', { hygiene: 3 }),
  v('shower_rain', 'shower_cabin', 'Душ «Тропічний дощ»', 990, ['#64748b', '#d6c7ae', '#334155', '#2f6f5e'], 'Кам’яна стіна й велика лійка.', { hygiene: 10, comfort: 6 }),
  v('bath_claw', 'bathtub_spa', 'Ванна на лапах', 720, ['#f8fafc', '#2f6f5e', '#7f2f39', '#1f2937'], 'Старовинна ванна із золотими лапами.', { hygiene: 8, comfort: 9, decor: 3 }),
  v('bath_jacuzzi', 'bathtub_spa', 'Гідромасажна ванна', 1480, ['#f8fafc', '#e2e8f0', '#334155'], 'Бульбашки, підсвітка й дерев’яний поміст.', { hygiene: 10, comfort: 10, fun: 6 }),
  v('toilet_smart', 'toilet_modern', 'Розумний унітаз', 640, ['#f8fafc', '#1f2937', '#e7e5e4'], 'Підігрів, підсвітка й кришка, що відчиняється сама.', { toilet: 10, hygiene: 5 }),
  v('sink_stone', 'vanity_sink', 'Умивальник «Камінь»', 520, WOOD, 'Кам’яна чаша та кругле дзеркало з підсвіткою.', { hygiene: 7, decor: 2 }),
  // ---- Screens ----
  v('tv_small', 'tv_console', 'Старенький телевізор', 230, WOOD, 'Опуклий екран і вусики-антени.', { fun: 3 }),
  v('tv_cinema', 'tv_console', 'Домашній кінотеатр', 1690, ['#1f2937', '#b8844c', '#f1f5f9'], 'Величезний екран, колонки й підсвітка.', { fun: 10 }),
  v('pc_gamer', 'desk_computer', 'Ігровий комп’ютер', 1290, ['#1f2937', '#f1f5f9', '#5c3a21'], 'Потужний блок із підсвіткою і великі колонки.', { fun: 9, skill: 9 }),
  // ---- Rugs ----
  v('rug_round', 'rug_cozy', 'Круглий килим', 150, CLOTH, 'М’які кола навколо центру.', { decor: 3, comfort: 3 }),
  v('rug_stripes', 'rug_cozy', 'Смугастий килим', 130, ['#5b8db8', '#b5654d', '#2f6f5e', '#475569'], 'Прості смуги з китицями.', { decor: 2, comfort: 3 }),
  v('rug_fluffy', 'rug_cozy', 'Пухнастий килим', 290, ['#f1ede3', '#c08497', '#94a3b8', '#d4a373'], 'Ноги тонуть у ворсі.', { decor: 4, comfort: 6 }),
  v('rug_persian', 'rug_cozy', 'Візерунчастий килим', 460, ['#7f2f39', '#2f4f6f', '#2f6f5e'], 'Рамки, ромби й довга історія.', { decor: 6, comfort: 4 }),
  // ---- Oak, clay and woven cloth (three/modelsEthno.ts) ----
  v('bed_d_carved', 'bed_double', 'Дубове ліжко з різьбленням', 1240, ETHNO, 'Високе узголів’я з меандром і ткана ковдра з китицями.', { sleep: 9, comfort: 8, decor: 4 }),
  v('bed_s_rattan', 'bed_single', 'Ліжко з ротанговим узголів’ям', 640, ETHNO, 'Плетені петлі над подушкою і смугастий плед.', { sleep: 7, comfort: 6, decor: 2 }),
  v('bed_c_carved', 'bed_child', 'Дитяче ліжко з бильцями', 560, ETHNO, 'Різьблені бильця бережуть малюка від падіння.', { sleep: 7, comfort: 7, decor: 2 }),
  v('sofa_oak', 'sofa_modern', 'Диван «Оселя»', 780, LINEN, 'Дубова рама, лляні подушки й вишиті думки.', { comfort: 8, sleep: 5, decor: 3 }),
  v('arm_wicker', 'armchair_classic', 'Плетене крісло', 380, LINEN, 'Лоза обіймає з усіх боків.', { comfort: 6, decor: 3 }),
  v('arm_slat', 'armchair_classic', 'Дубове крісло з рейками', 460, LINEN, 'Рейки з боків і товсті лляні подушки.', { comfort: 7, decor: 2 }),
  v('chair_carved', 'dining_chair', 'Різьблений стілець', 190, OAKS, 'Різьблена спинка й солом’яне сидіння.', { comfort: 5, decor: 2 }),
  v('chair_ladder', 'dining_chair', 'Сільський стілець', 90, OAKS, 'Три поперечки в спинці й солом’яне сидіння.', { comfort: 4 }),
  v('chair_oak_round', 'dining_chair', 'Стілець з обіймами', 170, OAKS, 'Округла спинка й м’яке кремове сидіння.', { comfort: 6, decor: 1 }),
  v('stool_oak', 'bar_stool', 'Барний стілець-сідло', 80, OAKS, 'Сидіння вигнуте, як сідло.', { comfort: 4 }),
  v('bench_ethno', 'outdoor_bench', 'Лавка з тканою подушкою', 210, ETHNO, 'Для столу, передпокою чи тераси.', { comfort: 5, decor: 2 }),
  v('table_trestle', 'table_rect', 'Дубовий стіл «Хутір»', 420, OAKS, 'Важка стільниця з дощок і міцні ноги з перекладиною.', { decor: 4 }),
  v('coffee_mosaic', 'coffee_table', 'Столик із мозаїкою', 340, OAKS, 'Різнобарвна мозаїка в круглій дубовій рамі.', { decor: 6 }),
  v('tv_carved', 'tv_console', 'Телевізор на різьбленій тумбі', 890, OAKS, 'Дверцята з ромбами, шухляда й великий екран.', { fun: 7, decor: 2 }),
  v('night_carved', 'nightstand_simple', 'Тумбочка з меандром', 130, OAKS, 'Дві шухляди, нижня з різьбленням.', { decor: 3 }),
  v('night_carved2', 'nightstand_simple', 'Тумбочка з ромбами', 140, OAKS, 'Дві шухляди, нижня висока, з ромбами.', { decor: 3 }),
  v('wardrobe_carved', 'wardrobe_oak', 'Різьблена шафа', 620, OAKS, 'Різьблені вставки, карниз і велика шухляда внизу.', { comfort: 7, decor: 3 }),
  v('counter_ethno', 'kitchen_counter', 'Кухонна шафка «Оселя»', 260, OAKS, 'Дуб і біла плитка на стільниці.', { cook: 4, decor: 2 }),
  v('sink_ethno', 'kitchen_sink', 'Мийка «Оселя»', 290, OAKS, 'Сталева чаша в білій плитці й різьблена панель.', { hygiene: 5, decor: 2 }),
  v('stove_ethno', 'kitchen_stove', 'Індукційна плита «Оселя»', 980, OAKS, 'Дубова шафка, духовка й скляна поверхня.', { cook: 8, decor: 2 }),
  v('island_ethno', 'kitchen_island', 'Різьблений острів', 760, OAKS, 'Різьблені панелі та два стільці-сідла.', { cook: 6, decor: 4 }),
  // ---- Corner kitchen, stone tops and soft furniture (three/modelsFolk.ts) ----
  v('corner_stone', 'kitchen_corner', 'Кутова тумба з каменем', 620, OAKS, 'Дубові дверцята й мармурова стільниця з бортиком.', { cook: 6, decor: 4 }),
  v('counter_corner_stone', 'counter_corner', 'Кут для тумб із каменем', 240, OAKS, 'Мармуровий куток на одну клітинку для тумб із каменем.', { decor: 3 }),
  v('counter_corner_white', 'counter_corner', 'Світлий кут для тумб', 160, ['#e7e5e4', '#3b7a6c', '#334155', '#d6b48c'], 'Куток на одну клітинку для простих кухонних тумб.', { decor: 1 }),
  v('counter_stone', 'kitchen_counter', 'Тумба з каменем', 320, OAKS, 'Три глибокі шухляди під мармуровою стільницею.', { cook: 5, decor: 3 }),
  v('sink_steel', 'kitchen_sink', 'Мийка в камені', 340, OAKS, 'Сталева чаша врівень із мармуром.', { hygiene: 6, decor: 2 }),
  v('stove_stone', 'kitchen_stove', 'Плита з духовкою «Камінь»', 1090, OAKS, 'Індукція в мармурі й велика сталева духовка.', { cook: 9, decor: 2 }),
  v('fridge_built', 'fridge_smart', 'Вбудований холодильник', 1180, OAKS, 'Ховається за дубовими дверима аж до стелі.', { fresh: 8, hunger: 7, decor: 3 }),
  v('island_marble', 'kitchen_island', 'Острів із мармуром', 890, OAKS, 'Довга мармурова стільниця й два стільці зі спинками.', { cook: 7, decor: 5 }),
  v('tall_corner', 'kitchen_tall_cabinet', 'Кутовий пенал', 460, OAKS, 'Різьблений карниз, чотири полиці для посуду й дверцята внизу.', { decor: 5 }),
  v('cupboard_arch', 'kitchen_tall_cabinet', 'Посудна шафа-арка', 420, OAKS, 'Кругла вгорі, з мисками й глечиками на полицях.', { decor: 6 }),
  v('table_slab', 'table_rect_long', 'Стіл «Морений дуб»', 640, ['#5c3a21', '#8a5a34', '#b98549', '#d6b48a'], 'Довга темна стільниця на ногах-плитах: сядуть восьмеро.', { decor: 6 }),
  v('chair_curved', 'dining_chair', 'Стілець із гнутою спинкою', 160, ['#5c3a21', '#8a5a34', '#b98549', '#d6b48a'], 'Темне дерево й світле м’яке сидіння.', { comfort: 6, decor: 2 }),
  v('stool_back', 'bar_stool', 'Барний стілець зі спинкою', 95, OAKS, 'Є куди спертися за сніданком.', { comfort: 5 }),
  v('sofa_module', 'sofa_lshape', 'Модульний диван «Терра»', 1180, ['#b5532f', '#ece2d0', '#8a8a5c', '#7d94a8', '#5c4a42'], 'Низькі м’які модулі та довге місце для ніг.', { comfort: 9, sleep: 7, decor: 3 }),
  v('arm_boucle', 'armchair_classic', 'Кругле крісло «Баранець»', 520, ['#f1ebdf', '#b5654d', '#8f9a86', '#c9b28d'], 'Кучерява вовна з усіх боків.', { comfort: 8, decor: 3 }),
  v('arm_wave', 'armchair_classic', 'Крісло «Хвиля»', 610, ['#f1ebdf', '#b5654d', '#8f9a86', '#c9b28d'], 'Одна м’яка хвиля від голови до ніг.', { comfort: 9, decor: 4 }),
  v('bench_curved', 'outdoor_bench', 'Банкетка з вигнутими боками', 260, OAKS, 'М’яка лавка в ноги до ліжка.', { comfort: 6, decor: 3 }),
  v('coffee_round', 'coffee_table', 'Круглий столик на чотирьох плахах', 260, ['#8a5a34', '#5c3a21', '#b98549', '#d6b48a'], 'Масив дерева, який не похитнеться.', { decor: 4 }),
  v('coffee_kidney', 'coffee_table', 'Столик-камінець', 290, ['#d6b48a', '#5c3a21', '#8a5a34', '#b98549'], 'Плавний, як галька з річки.', { decor: 5 }),
  v('bed_d_terra', 'bed_double', 'М’яке ліжко «Терра»', 1380, ['#b5654d', '#8a8a5c', '#7d94a8', '#c9b28d'], 'Кремова оббивка, теракотова ковдра й оливковий плед.', { sleep: 10, comfort: 9, decor: 3 }),
  v('bed_c_tent', 'bed_child', 'Ліжечко з балдахіном', 690, ETHNO, 'Легкі завіси, бильця й клаптикова ковдра.', { sleep: 8, comfort: 7, decor: 4 }),
  v('bed_c_rails', 'bed_child', 'Ліжечко з клаптиковою ковдрою', 480, ETHNO, 'Заокруглені бильця з рейок, не випадеш.', { sleep: 7, comfort: 6, decor: 2 }),
  v('bed_s_tent', 'bed_single', 'Ліжко під шатром', 820, ETHNO, 'Шатро зі стелі, дуб і клаптикова ковдра. Для дітей і підлітків.', { sleep: 8, comfort: 7, decor: 5 }),
  v('cradle_wood', 'baby_bassinet', 'Підвісна люлька', 290, OAKS, 'Рейковий кошик гойдається на вигнутих полозах.', { sleep: 7, comfort: 6, decor: 2 }),
  v('night_soft', 'nightstand_simple', 'Заокруглена тумбочка', 120, OAKS, 'Шухляда вгорі, відкрита ніша для книжок.', { decor: 3 }),
  v('shelf_kids', 'bookshelf_tall', 'Дитячий стелаж', 520, OAKS, 'Іграшки, книжки й лляні дверцята з ручками-півмісяцями.', { fun: 7, skill: 6, decor: 4 }),
  v('toy_chest', 'toy_box', 'Дубова скриня для іграшок', 140, OAKS, 'Прорізні ручки й рівна кришка: на ній теж можна щось поставити.', { fun: 6, decor: 2 }),
  v('desk_hutch', 'desk_simple', 'Стіл із надбудовою', 290, OAKS, 'Шухлядки під рукою і місце для зошитів.', { skill: 5, decor: 2 }),
  v('desk_shelves', 'desk_simple', 'Стіл-стелаж із полицями', 420, OAKS, 'Книжки до самої стелі, все поруч.', { skill: 7, decor: 3 }),
  v('desk_peg', 'desk_simple', 'Стіл із дошкою для дрібниць', 460, OAKS, 'Козли, крісло на коліщатках і тумба з шухлядами.', { skill: 7, comfort: 3 }),
  v('desk_cork', 'desk_simple', 'Стіл із корковою дошкою', 360, OAKS, 'Нотатки на видному місці, полиця згори.', { skill: 6, decor: 2 }),
  v('ceiling_feather', 'ceiling_pendant', 'Пухнаста хмара', 240, ['#f3eee4', '#d9a78f', '#c9d2d6'], 'Вовняні жмутики, крізь які світло стає м’яким.', { decor: 6 }),
  v('ceiling_wicker', 'ceiling_pendant', 'Плетений капелюх', 190, ['#a9713f', '#c08f4e', '#5c3a21'], 'Широкий плетений купол над столом.', { decor: 5 }),
  v('ceiling_petals', 'ceiling_pendant', 'Червона квітка', 260, ['#b8322f', '#d9a78f', '#f1ebdf', '#d79a4a'], 'П’ять рядів пелюсток довкола лампочки.', { decor: 7 }),
  v('ceiling_cone', 'ceiling_pendant', 'Широкий конус у складочку', 170, ['#efe4cf', '#d9a78f', '#8f9a86'], 'Легкий, як парасолька.', { decor: 4 }),
  v('ceiling_lantern', 'ceiling_pendant', 'Гранований ліхтар', 210, ['#efe1c8', '#d9a78f', '#c9d2d6'], 'Тканина на тонких дерев’яних ребрах.', { decor: 5 }),
  v('sconce_shade', 'sconce_brass', 'Латунне бра з абажуром', 130, ['#c9a14e', '#1f2937', '#cbd5e1'], 'Білий абажур на вигнутій ніжці.', { decor: 4 }),
  v('sconce_candle', 'sconce_brass', 'Бра-свічка', 90, ['#c9a14e', '#1f2937', '#cbd5e1'], 'Одна свічка на латунному кружальці.', { decor: 3 }),
  v('sconce_sun', 'sconce_brass', 'Бра «Сонечко»', 140, ['#c0653a', '#d79a4a', '#ece2d0'], 'Керамічні промені й тепле обличчя: для дитячої.', { decor: 5 }),
  v('pouf_knit', 'pouf_round', 'В’язаний пуф', 110, ['#c0653a', '#ece2d0', '#8f9a86', '#7d94a8'], 'Зв’язаний товстою вовною.', { comfort: 4, decor: 2 }),
  v('plant_ficus', 'plant_monstera', 'Фікус у глиняному горщику', 95, CLAYS, 'Високий, із блискучим листям.', { decor: 5 }),
  v('plant_fern', 'plant_monstera', 'Папороть у глиняному горщику', 75, CLAYS, 'Пишна зелена хмара.', { decor: 4 }),
  v('ceiling_rattan', 'ceiling_pendant', 'Плетена куля', 160, ['#c08f4e', '#8a5a34', '#ece2d0'], 'Ротанг кидає теплі тіні.', { decor: 5 }),
  v('ceiling_clay_pink', 'ceiling_pendant', 'Глиняна крапля', 150, ['#d9a78f', '#ece2d0', '#8f9a86'], 'Широкий світильник із рожевої глини.', { decor: 4 }),
  v('ceiling_clay_bell', 'ceiling_pendant', 'Теракотовий дзвоник', 130, ['#b3603c', '#d9a78f', '#ece2d0'], 'Маленький і теплий, гарний над столом.', { decor: 3 }),
  v('ceiling_brass_globes', 'ceiling_chandelier', 'Латунна люстра з кулями', 480, ['#c9a14e', '#1f2937', '#cbd5e1'], 'Вісім матових куль на тонких променях.', { decor: 7 }),
  v('ceiling_line', 'ceiling_globes', 'Світлова лінія', 240, ['#1f2937', '#c9a14e', '#f1f5f9'], 'Тонка планка з рівним світлом: до столу чи острова.', { decor: 4 }),
  v('ceiling_spots', 'ceiling_globes', 'Три латунні споти', 210, ['#c9a14e', '#1f2937', '#f1f5f9'], 'Кожен світить у свій бік.', { decor: 4 }),
  v('floor_lamp_linen', 'floor_lamp', 'Торшер із лляним абажуром', 190, ['#efe4cf', '#d9a78f', '#c9b28d'], 'Дубова ніжка й шнурок-вимикач.', { decor: 4 }),
  v('lamp_linen', 'table_lamp', 'Керамічна лампа', 85, ['#ece2d0', '#b3603c', '#8f9a86'], 'Кремова кераміка й лляний абажур.', { decor: 3 }),
  v('lamp_pleated', 'table_lamp', 'Лампа з плісе', 95, ['#b3603c', '#ece2d0', '#8f9a86'], 'Абажур у складочку на теракотовій ніжці.', { decor: 3 }),
  v('sconce_hourglass', 'sconce_brass', 'Бра «Пісочний годинник»', 95, ['#1f2937', '#c9a14e', '#f1f5f9'], 'Світить і вгору, і вниз.', { decor: 3 }),
  v('sconce_fluted', 'sconce_brass', 'Керамічне бра', 120, ['#ece2d0', '#d9a78f', '#b3603c'], 'Рифлена кераміка м’яко сяє.', { decor: 4 }),
  // ---- Empty desks, chairs on castors, computers ----
  v('desk_nord', 'desk_open', 'Порожній стіл «Норд»', 190, ['#f4f1ea', '#cfd8d3', '#d9a78f', '#334155'], 'Світлий, легкий, із двома шухлядами на шкіряних петельках.', { skill: 5, decor: 3 }),
  v('desk_folk', 'desk_open', 'Різьблений порожній стіл', 260, OAKS, 'Точені ніжки й різьблена шухляда, як у бабусиній світлиці.', { skill: 5, decor: 5 }),
  v('desk_glass', 'desk_open', 'Скляний стіл «Повітря»', 310, ['#c9a14e', '#1f2937', '#cbd5e1'], 'Скло на тонкій латуні: кімната здається більшою.', { skill: 5, decor: 5 }),
  v('desk_loft', 'desk_wide', 'Великий стіл «Лофт»', 420, WOOD, 'Товста дошка на схрещених сталевих прутах.', { skill: 6, decor: 4 }),
  v('desk_round', 'desk_wide', 'Стіл «Галька»', 560, OAKS, 'М’які кути й дві рифлені опори.', { skill: 7, decor: 6 }),
  v('desk_neon', 'desk_wide', 'Ігровий стіл «Неон»', 590, ['#38bdf8', '#a855f7', '#f43f5e', '#4ade80'], 'Чорна стільниця зі світловою лінією по краю.', { fun: 4, skill: 7, decor: 3 }),
  v('desk_cabinet', 'desk_wide', 'Кабінетний стіл «Професор»', 780, ['#5c3a21', '#7a4a2b', '#8a5a34', '#2b211b'], 'Зелена шкіра, латунь і десять шухляд.', { skill: 8, decor: 6 }),
  v('desk_marble', 'desk_wide', 'Мармуровий стіл «Перлина»', 980, ['#2f6f5e', '#f3f0ea', '#d9a78f', '#3b4a7a'], 'Білий мармур на латунних ніжках.', { skill: 8, decor: 8 }),
  v('chair_swivel', 'dining_chair', 'Крісло на коліщатках', 140, CLOTH, 'М’яка вигнута спинка: зручно за письмовим столом.', { comfort: 5 }),
  v('chair_gamer', 'dining_chair', 'Ігрове крісло', 290, ['#f43f5e', '#38bdf8', '#a855f7', '#f1f5f9'], 'Висока спинка тримає навіть у фінальному бою.', { comfort: 7 }),
  v('chair_boss', 'dining_chair', 'Крісло «Директор»', 390, LEATHER, 'Стьобана спинка й латунна основа.', { comfort: 8, decor: 3 }),
  v('computer_candy', 'decor_computer', 'Моноблок «Льодяник»', 690, ['#7fb7a6', '#d9a78f', '#5b8db8', '#facc15', '#f4f1ea'], 'Тонкий, яскравий, усе в одному корпусі.', { fun: 7, skill: 7, decor: 3 }),
  v('computer_player', 'decor_computer', 'Вигнутий ігровий монітор', 990, ['#38bdf8', '#a855f7', '#f43f5e', '#4ade80'], 'Широка картинка й підсвічена клавіатура.', { fun: 9, skill: 7 }),
];

export const variantItem = (x: Variant, base: FurnitureCatalogItem): FurnitureCatalogItem => ({
  ...base,
  id: x.id,
  variantOf: x.base,
  name: x.name,
  price: x.price,
  swatches: x.swatches,
  defaultColor: x.swatches[0],
  description: x.about,
  packId: undefined,
  eventRewardId: undefined,
});
