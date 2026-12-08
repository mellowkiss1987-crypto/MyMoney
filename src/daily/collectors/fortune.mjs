/**
 * 오늘의 띠별 운세 (12간지 × 5개 출생연도) 및 별자리 운세 (12궁 + 행운의 아이템)
 * - 실행 날짜(YYYY-MM-DD)의 실제 전통 60갑자 일진(천간·지지)과 오행 상생·상극 및 결정론적 시드를 결합해
 *   매일 완전히 새로운 자연스러운 한국어 한 줄 운세를 생성합니다.
 */

const STEMS = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
const BRANCHES = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];

const ZODIACS = [
  { id: 'rat', name: '쥐띠', years: ['72년', '84년', '96년', '08년', '20년'], branchIdx: 0 },
  { id: 'ox', name: '소띠', years: ['61년', '73년', '85년', '97년', '09년'], branchIdx: 1 },
  { id: 'tiger', name: '호랑이띠', years: ['62년', '74년', '86년', '98년', '10년'], branchIdx: 2 },
  { id: 'rabbit', name: '토끼띠', years: ['63년', '75년', '87년', '99년', '11년'], branchIdx: 3 },
  { id: 'dragon', name: '용띠', years: ['64년', '76년', '88년', '00년', '12년'], branchIdx: 4 },
  { id: 'snake', name: '뱀띠', years: ['65년', '77년', '89년', '01년', '13년'], branchIdx: 5 },
  { id: 'horse', name: '말띠', years: ['66년', '78년', '90년', '02년', '14년'], branchIdx: 6 },
  { id: 'sheep', name: '양띠', years: ['67년', '79년', '91년', '03년', '15년'], branchIdx: 7 },
  { id: 'monkey', name: '원숭이띠', years: ['68년', '80년', '92년', '04년', '16년'], branchIdx: 8 },
  { id: 'rooster', name: '닭띠', years: ['69년', '81년', '93년', '05년', '17년'], branchIdx: 9 },
  { id: 'dog', name: '개띠', years: ['70년', '82년', '94년', '06년', '18년'], branchIdx: 10 },
  { id: 'pig', name: '돼지띠', years: ['71년', '83년', '95년', '07년', '19년'], branchIdx: 11 },
];

const HOROSCOPES = [
  { id: 'aries', name: '양자리', period: '3.21~4.19' },
  { id: 'taurus', name: '황소자리', period: '4.20~5.20' },
  { id: 'gemini', name: '쌍둥이자리', period: '5.21~6.21' },
  { id: 'cancer', name: '게자리', period: '6.22~7.22' },
  { id: 'leo', name: '사자자리', period: '7.23~8.22' },
  { id: 'virgo', name: '처녀자리', period: '8.23~9.22' },
  { id: 'libra', name: '천칭자리', period: '9.23~10.22' },
  { id: 'scorpio', name: '전갈자리', period: '10.23~11.22' },
  { id: 'sagittarius', name: '사수자리', period: '11.23~12.24' },
  { id: 'capricorn', name: '염소자리', period: '12.25~1.19' },
  { id: 'aquarius', name: '물병자리', period: '1.20~2.18' },
  { id: 'pisces', name: '물고기자리', period: '2.19~3.20' },
];

// 길운(상승) / 평운(안정) / 신중(조심) 어휘 풀 (레퍼런스 _19.jpg 톤과 길이 맞춤: 13~18자)
const ZODIAC_LINES_GOOD = [
  '금전운이 상승세를 타는 날',
  '귀인의 도움으로 일이 풀리는 날',
  '그간의 노력이 보상받는 날',
  '기다리던 반가운 소식이 오는 날',
  '매력과 실력이 돋보이는 날',
  '모든 방면으로 운이 트이는 날',
  '대인 관계에 행운이 깃드는 날',
  '당당하게 승부수를 던지는 날',
  '재물과 기회가 함께 들어오는 날',
  '주변 사람들에게 인정받는 날',
  '새로운 제안이 이익으로 이어져',
  '막혔던 일에 돌파구가 열리는 날',
  '뜻밖의 행운이 찾아오는 날',
  '적극적으로 나설수록 유리한 날',
  '자신감을 갖고 추진하면 좋은 날',
  '좋은 인연을 만날 수 있는 날',
  '작은 시도가 큰 결실로 돌아와',
  '마음먹은 대로 순조로운 하루',
  '협업에서 시너지가 커지는 날',
  '기분 좋은 제안이 들려오는 날',
  '실속 있는 이익을 거두는 날',
  '애정운과 대인운이 함께 빛나',
  '오전부터 활기차게 풀리는 날',
  '현명한 판단이 돋보이는 하루',
];

const ZODIAC_LINES_STEADY = [
  '끝까지 성실함을 잃지 말아야',
  '부지런히 움직여야 얻는 날',
  '온전하게 자신에게 집중해야',
  '우선순위에 따라 일을 행해야',
  '가족과 행복한 시간을 보내야',
  '재충전의 시간이 필요한 날',
  '차분히 내실을 다져야 하는 날',
  '상대의 진심에 귀를 기울여야',
  '일상을 벗어나 힐링하는 날',
  '그리운 이에게 연락을 해봐야',
  '기본 원칙을 지킬수록 유리해',
  '가까운 이의 조언을 참고해야',
  '계획표를 점검하고 정리할 때',
  '혼자서 씩씩하게 해결할 수 있어',
  '여유를 갖고 한 템포 쉬어가야',
  '자신의 힘으로 이익을 거둬야',
  '산책으로 머릿속을 정리해야',
  '주변 정돈이 행운을 부르는 날',
  '꼼꼼한 마무리가 신뢰를 쌓아',
  '작은 약속도 소중히 지켜야',
  '건강과 컨디션 관리에 집중해',
  '주변과 정보를 나누면 도움 돼',
  '평소 루틴을 유지하면 무난해',
  '배움에서 새로운 힌트를 얻어',
];

const ZODIAC_LINES_CAUTION = [
  '가까운 이와 갈등을 피해야',
  '다툼을 피하고 조용히 보내야',
  '욕심을 버리고 순리를 따라야',
  '금전 관리에 신중을 기해야',
  '충동적인 지출을 자제해야',
  '먼저 화해를 청하면 풀리는 날',
  '전진을 위해 일보 후퇴해야',
  '끝까지 긴장을 풀지 말아야',
  '나의 비밀을 발설하지 말아야',
  '서두르기보다 확인이 필요한 날',
  '멘탈을 잡고 마음을 추슬러야',
  '인내심을 발휘해서 해결해야',
  '과욕을 부리면 손해가 따르는 날',
  '말 한마디에 신중해야 하는 날',
  '계약·약속은 한 번 더 살펴야',
  '무엇이든 과유불급을 명심해야',
  '남의 시선보다 실속을 챙겨야',
  '무리한 일정은 조율하는 게 좋아',
  '감정적인 대응은 피해야 유리해',
  '돌다리도 두드려 보고 건너야',
];

const HOROSCOPE_MESSAGES = [
  '하던 일을 정리하고 끝까지 마무리 짓길',
  '당당하고 똑똑하게 행동하면 대접받음',
  '몸과 마음이 바빠도 부지런히 움직이길',
  '모든 일이 순조로우니 좋은 결과가 기대됨',
  '사소한 말실수를 줄이면 인맥이 단단해짐',
  '우연히 귀인을 만나 힘든 문제를 해결!',
  '지나간 일을 후회하지 말고 목표를 향해 GO',
  '공과 사를 명확히 구분해야 길한 하루',
  '쉬엄쉬엄 창의력을 발휘하면 기회가 옴',
  '혼란과 변화 속에서 새로운 기회가 보임',
  '그동안의 스트레스를 시원히 날려버리길',
  '새로운 일을 시도하면 좋은 기회를 얻음',
  '작은 소비를 줄이고 재정 계획을 다질 때',
  '주변의 응원이 큰 힘이 되는 따뜻한 하루',
  '직감이 예리하니 첫 느낌을 믿어봐도 좋음',
  '미뤄둔 연락을 먼저 건네면 반가운 소식이',
  '집중력이 높아져 업무 효율이 크게 오름',
  '유연한 태도가 뜻밖의 협상을 성공시킴',
  '오후로 갈수록 컨디션과 운세가 상승세',
  '욕심을 비우고 현재에 집중할수록 행운이',
  '꼼꼼한 점검이 실수를 막고 신뢰를 높임',
  '오랜 고민에 명쾌한 해답이 떠오르는 날',
  '적극적인 소통이 좋은 인연으로 이어짐',
  '가벼운 휴식과 산책이 행운을 불러옴',
];

const LUCKY_ITEMS = [
  '텀블러', '노트', '향수', '스카프', '손목시계', '선글라스', '에코백',
  '만년필', '머그컵', '이어폰', '도서', '니트', '카드지갑', '우산',
  '립밤', '모자', '핸드크림', '키링', '목걸이', '티셔츠', '안경', '다이어리',
];

const LUCKY_COLORS = [
  '네이비', '아이보리', '베이지', '하늘색', '민트', '코랄', '올리브',
  '회색', '버건디', '라벤더', '카키', '머스타드', '흰색', '군청', '갈색', '핑크',
];

/**
 * 결정론적 PRNG (Mulberry32)
 */
function createRng(seedInt) {
  let a = seedInt >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * 그레고리력 날짜 -> 전통 60갑자 일진 계산 (기준일: 2000-01-01 = 무오일, 인덱스 54)
 */
function getDayGanji(year, month, day) {
  const ref = Date.UTC(2000, 0, 1);
  const cur = Date.UTC(year, month - 1, day);
  const diffDays = Math.floor((cur - ref) / 86400000);
  const idx = (((54 + diffDays) % 60) + 60) % 60;
  const stemIdx = idx % 10;
  const branchIdx = idx % 12;
  return {
    idx,
    stemIdx,
    branchIdx,
    label: `${STEMS[stemIdx]}${BRANCHES[branchIdx]}일`,
  };
}

function pickUnique(pool, rng, usedSet) {
  const available = pool.filter((item) => !usedSet.has(item));
  const source = available.length > 0 ? available : pool;
  const chosen = source[Math.floor(rng() * source.length)];
  usedSet.add(chosen);
  return chosen;
}

export function generateDailyFortunes(dateParts) {
  const ganji = getDayGanji(dateParts.year, dateParts.month, dateParts.day);
  const rng = createRng(hashString(`MyMoney-Fortune-${dateParts.isoDate}`));

  // 1. 띠별 운세 (12띠 × 5연도 = 60줄, 중복 최소화)
  const usedZodiacLines = new Set();
  const zodiacItems = ZODIACS.map((z) => {
    // 일진 지지와 삼합(+4/+8) 또는 육합이면 길운 비율 상승, 충(+6)이면 신중 비율 상승
    const diff = ((z.branchIdx - ganji.branchIdx) + 12) % 12;
    const isGoodDay = diff === 0 || diff === 4 || diff === 8;
    const isCautionDay = diff === 6;

    const entries = z.years.map((yearLabel, yIdx) => {
      const r = rng();
      let pool;
      if (isGoodDay) {
        pool = r < 0.62 ? ZODIAC_LINES_GOOD : r < 0.9 ? ZODIAC_LINES_STEADY : ZODIAC_LINES_CAUTION;
      } else if (isCautionDay) {
        pool = r < 0.55 ? ZODIAC_LINES_CAUTION : r < 0.88 ? ZODIAC_LINES_STEADY : ZODIAC_LINES_GOOD;
      } else {
        pool =
          (yIdx + ganji.stemIdx) % 3 === 0
            ? ZODIAC_LINES_GOOD
            : (yIdx + ganji.stemIdx) % 3 === 1
            ? ZODIAC_LINES_STEADY
            : ZODIAC_LINES_CAUTION;
      }
      return {
        year: yearLabel,
        text: pickUnique(pool, rng, usedZodiacLines),
      };
    });

    return {
      id: z.id,
      name: z.name,
      entries,
    };
  });

  // 2. 별자리 운세 (12별자리 + 행운의 아이템·색상·숫자)
  const usedHoroscopeMsgs = new Set();
  const usedItems = new Set();
  const horoscopeItems = HOROSCOPES.map((h) => {
    const message = pickUnique(HOROSCOPE_MESSAGES, rng, usedHoroscopeMsgs);
    const luckyItem = pickUnique(LUCKY_ITEMS, rng, usedItems);
    const luckyColor = LUCKY_COLORS[Math.floor(rng() * LUCKY_COLORS.length)];
    const luckyNumber = Math.floor(rng() * 29) + 1;

    return {
      id: h.id,
      name: h.name,
      period: h.period,
      message,
      luckyItem,
      luckyColor,
      luckyNumber,
    };
  });

  return {
    date: dateParts.isoDate,
    ganji: ganji.label,
    zodiacItems,
    horoscopeItems,
  };
}
