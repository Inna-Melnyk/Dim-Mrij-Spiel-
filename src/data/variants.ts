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
  v('rug_round', 'rug_woven', 'Круглий килим', 150, CLOTH, 'М’які кола навколо центру.', { decor: 3, comfort: 3 }),
  v('rug_stripes', 'rug_woven', 'Смугастий килим', 130, ['#5b8db8', '#b5654d', '#2f6f5e', '#475569'], 'Прості смуги з китицями.', { decor: 2, comfort: 3 }),
  v('rug_fluffy', 'rug_woven', 'Пухнастий килим', 290, ['#f1ede3', '#c08497', '#94a3b8', '#d4a373'], 'Ноги тонуть у ворсі.', { decor: 4, comfort: 6 }),
  v('rug_persian', 'rug_woven', 'Візерунчастий килим', 460, ['#7f2f39', '#2f4f6f', '#2f6f5e'], 'Рамки, ромби й довга історія.', { decor: 6, comfort: 4 }),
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
