/**
 * 日文假名與行內 Ruby 轉羅馬拼音工具（Hepburn 式）
 */

const INLINE_RUBY_REGEX = /\{([^{}|]+)\|([^{}|]+)\}/g
const CJK_IDEOGRAPH_REGEX = /[\u4E00-\u9FFF\u3400-\u4DBF]/
const KANA_REGEX = /[\u3040-\u309F\u30A0-\u30FF]/

const DIGRAPH_ROMAJI: Record<string, string> = {
  きゃ: 'kya',
  きゅ: 'kyu',
  きょ: 'kyo',
  しゃ: 'sha',
  しゅ: 'shu',
  しょ: 'sho',
  ちゃ: 'cha',
  ちゅ: 'chu',
  ちょ: 'cho',
  にゃ: 'nya',
  にゅ: 'nyu',
  にょ: 'nyo',
  ひゃ: 'hya',
  ひゅ: 'hyu',
  ひょ: 'hyo',
  みゃ: 'mya',
  みゅ: 'myu',
  みょ: 'myo',
  りゃ: 'rya',
  りゅ: 'ryu',
  りょ: 'ryo',
  ぎゃ: 'gya',
  ぎゅ: 'gyu',
  ぎょ: 'gyo',
  じゃ: 'ja',
  じゅ: 'ju',
  じょ: 'jo',
  ぢゃ: 'ja',
  ぢゅ: 'ju',
  ぢょ: 'jo',
  びゃ: 'bya',
  びゅ: 'byu',
  びょ: 'byo',
  ぴゃ: 'pya',
  ぴゅ: 'pyu',
  ぴょ: 'pyo',
  ふぁ: 'fa',
  ふぃ: 'fi',
  ふぇ: 'fe',
  ふぉ: 'fo',
  てぃ: 'ti',
  でぃ: 'di',
  とぅ: 'tu',
  どぅ: 'du',
  うぃ: 'wi',
  うぇ: 'we',
  うぉ: 'wo',
  ヴぁ: 'va',
  ヴぃ: 'vi',
  ヴぇ: 've',
  ヴぉ: 'vo',
  ちぇ: 'che',
  しぇ: 'she',
  じぇ: 'je',
}

const MONOGRAPH_ROMAJI: Record<string, string> = {
  あ: 'a',
  い: 'i',
  う: 'u',
  え: 'e',
  お: 'o',
  ぁ: 'a',
  ぃ: 'i',
  ぅ: 'u',
  ぇ: 'e',
  ぉ: 'o',
  か: 'ka',
  き: 'ki',
  く: 'ku',
  け: 'ke',
  こ: 'ko',
  さ: 'sa',
  し: 'shi',
  す: 'su',
  せ: 'se',
  そ: 'so',
  た: 'ta',
  ち: 'chi',
  つ: 'tsu',
  て: 'te',
  と: 'to',
  な: 'na',
  に: 'ni',
  ぬ: 'nu',
  ね: 'ne',
  の: 'no',
  は: 'ha',
  ひ: 'hi',
  ふ: 'fu',
  へ: 'he',
  ほ: 'ho',
  ま: 'ma',
  み: 'mi',
  む: 'mu',
  め: 'me',
  も: 'mo',
  や: 'ya',
  ゆ: 'yu',
  よ: 'yo',
  ゃ: 'ya',
  ゅ: 'yu',
  ょ: 'yo',
  ら: 'ra',
  り: 'ri',
  る: 'ru',
  れ: 're',
  ろ: 'ro',
  わ: 'wa',
  ゐ: 'wi',
  ゑ: 'we',
  を: 'o',
  ん: 'n',
  が: 'ga',
  ぎ: 'gi',
  ぐ: 'gu',
  げ: 'ge',
  ご: 'go',
  ざ: 'za',
  じ: 'ji',
  ず: 'zu',
  ぜ: 'ze',
  ぞ: 'zo',
  だ: 'da',
  ぢ: 'ji',
  づ: 'zu',
  で: 'de',
  ど: 'do',
  ば: 'ba',
  び: 'bi',
  ぶ: 'bu',
  べ: 'be',
  ぼ: 'bo',
  ぱ: 'pa',
  ぴ: 'pi',
  ぷ: 'pu',
  ぺ: 'pe',
  ぽ: 'po',
  ヴ: 'vu',
}

/**
 * 將行內 `{漢字|かな}` 標記替換為讀音假名
 */
export function extractRubyReading(input: string): string {
  if (!input) return ''
  return input.replace(INLINE_RUBY_REGEX, '$2')
}

function katakanaToHiragana(input: string): string {
  let result = ''
  for (const ch of input) {
    const code = ch.charCodeAt(0)
    // 保留長音記號 ー (U+30FC) 與 ヴ (U+30F4)
    if (code >= 0x30a1 && code <= 0x30f3) {
      result += String.fromCharCode(code - 0x60)
    } else if (code === 0x30fd || code === 0x30fe) {
      result += String.fromCharCode(code - 0x60)
    } else {
      result += ch
    }
  }
  return result
}

function transliterateHiragana(hiragana: string, extendLongVowels: boolean): string {
  let out = ''
  let i = 0

  while (i < hiragana.length) {
    const ch = hiragana[i]!

    if (ch === 'っ') {
      const nextPair = hiragana.slice(i + 1, i + 3)
      const nextSingle = hiragana[i + 1] || ''
      const nextRomaji = DIGRAPH_ROMAJI[nextPair] || MONOGRAPH_ROMAJI[nextSingle] || ''
      if (nextRomaji) {
        const consonant = nextRomaji.startsWith('ch') ? 't' : nextRomaji[0]!
        if (!'aeiou'.includes(consonant)) {
          out += consonant
        }
      }
      i += 1
      continue
    }

    if (ch === 'ー') {
      if (extendLongVowels && out.length > 0) {
        const lastChar = out[out.length - 1]!
        if ('aeiou'.includes(lastChar)) {
          out += lastChar
        }
      }
      i += 1
      continue
    }

    const pair = hiragana.slice(i, i + 2)
    if (pair.length === 2 && DIGRAPH_ROMAJI[pair]) {
      out += DIGRAPH_ROMAJI[pair]
      i += 2
      continue
    }

    if (MONOGRAPH_ROMAJI[ch]) {
      out += MONOGRAPH_ROMAJI[ch]
      i += 1
      continue
    }

    if (/[a-zA-Z0-9\s]/.test(ch)) {
      out += ch.toLowerCase()
    } else if (ch === '・' || ch === '　') {
      out += ' '
    }
    i += 1
  }

  return out.replace(/\s+/g, ' ').trim()
}

/**
 * 將純假名或含行內注音的標題轉為 Hepburn 羅馬拼音變體（最多回傳 2 種：長音展開版與簡化版）。
 * 若仍有未標注音的漢字，則回傳空陣列以免產生半漢半羅馬的雜訊。
 */
export function kanaToRomajiVariants(input: string): string[] {
  const reading = extractRubyReading(input).trim()
  if (!reading) return []
  if (CJK_IDEOGRAPH_REGEX.test(reading)) return []
  if (!KANA_REGEX.test(reading)) return []

  const hiragana = katakanaToHiragana(reading)
  const variants = [
    transliterateHiragana(hiragana, true),
    transliterateHiragana(hiragana, false),
  ].filter(Boolean)

  return [...new Set(variants)]
}
