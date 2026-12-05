/**
 * Global Countries (195+ Sovereign Nations & Territories),
 * Languages (105+ World Languages), Currency Metadata, and Instant Core UI Dictionary
 * Powers VibeLoop Global Editions (https://noctis.social/<cc> and /<cc>/<lang>)
 */

export type WorldRegion =
  | 'Africa'
  | 'Americas'
  | 'Asia'
  | 'Europe'
  | 'Middle East'
  | 'Oceania'
  | 'Caribbean';

export interface CountrySpec {
  code: string; // ISO 3166-1 alpha-2 uppercase (e.g. "US", "GH", "FR", "JP")
  name: string; // English name
  nativeName: string; // Native local name
  region: WorldRegion;
  defaultLang: string; // Primary language code
  languages: string[]; // Commonly spoken language codes
  currency: string; // ISO 4217 currency code
  currencySymbol: string;
}

export interface LanguageSpec {
  code: string; // ISO 639-1 / BCP-47 code supported by translation API
  name: string; // English name
  nativeName: string; // Native script name
  rtl?: boolean;
}

export const RTL_LANG_CODES = new Set([
  'ar',
  'he',
  'iw',
  'ur',
  'fa',
  'ps',
  'sd',
  'ku',
  'ug',
  'dv',
  'yi',
]);

export function countryFlagEmoji(code: string): string {
  const cc = String(code || 'US').toUpperCase();
  if (!/^[A-Z]{2}$/.test(cc)) return '🌍';
  return String.fromCodePoint(...[...cc].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

// Compact tuple format: [code, name, nativeName, region, defaultLang, currency, currencySymbol, extraLangs?]
type CountryRow = [
  string,
  string,
  string,
  WorldRegion,
  string,
  string,
  string,
  string[]?
];

const COUNTRY_ROWS: CountryRow[] = [
  // Featured & Major Global Markets first, followed by complete A-Z world coverage (all 195+ nations & territories)
  ['US', 'United States', 'United States', 'Americas', 'en', 'USD', '$', ['en', 'es']],
  ['GH', 'Ghana', 'Ghana', 'Africa', 'en', 'GHS', 'GH₵', ['en', 'ak', 'ee', 'gaa', 'ha']],
  ['NG', 'Nigeria', 'Nigeria', 'Africa', 'en', 'NGN', '₦', ['en', 'yo', 'ig', 'ha']],
  ['GB', 'United Kingdom', 'United Kingdom', 'Europe', 'en', 'GBP', '£', ['en', 'cy']],
  ['CA', 'Canada', 'Canada', 'Americas', 'en', 'CAD', 'CA$', ['en', 'fr']],
  ['FR', 'France', 'France', 'Europe', 'fr', 'EUR', '€', ['fr']],
  ['DE', 'Germany', 'Deutschland', 'Europe', 'de', 'EUR', '€', ['de']],
  ['ES', 'Spain', 'España', 'Europe', 'es', 'EUR', '€', ['es', 'ca', 'eu', 'gl']],
  ['IT', 'Italy', 'Italia', 'Europe', 'it', 'EUR', '€', ['it']],
  ['BR', 'Brazil', 'Brasil', 'Americas', 'pt', 'BRL', 'R$', ['pt']],
  ['MX', 'Mexico', 'México', 'Americas', 'es', 'MXN', 'MX$', ['es']],
  ['JP', 'Japan', '日本', 'Asia', 'ja', 'JPY', '¥', ['ja']],
  ['KR', 'South Korea', '대한민국', 'Asia', 'ko', 'KRW', '₩', ['ko']],
  ['CN', 'China', '中国', 'Asia', 'zh-CN', 'CNY', '¥', ['zh-CN']],
  ['IN', 'India', 'भारत', 'Asia', 'hi', 'INR', '₹', ['hi', 'en', 'bn', 'ta', 'te', 'mr', 'gu', 'pa', 'kn', 'ml']],
  ['AU', 'Australia', 'Australia', 'Oceania', 'en', 'AUD', 'A$', ['en']],
  ['ZA', 'South Africa', 'South Africa', 'Africa', 'en', 'ZAR', 'R', ['en', 'zu', 'xh', 'af']],
  ['KE', 'Kenya', 'Kenya', 'Africa', 'sw', 'KES', 'KSh', ['sw', 'en']],
  ['AE', 'United Arab Emirates', 'الإمارات', 'Middle East', 'ar', 'AED', 'د.إ', ['ar', 'en']],
  ['SA', 'Saudi Arabia', 'السعودية', 'Middle East', 'ar', 'SAR', 'ر.س', ['ar']],
  // Complete Worldwide Directory (Alphabetical)
  ['AF', 'Afghanistan', 'افغانستان', 'Asia', 'ps', 'AFN', '؋', ['ps', 'fa']],
  ['AL', 'Albania', 'Shqipëria', 'Europe', 'sq', 'ALL', 'L', ['sq']],
  ['DZ', 'Algeria', 'الجزائر', 'Africa', 'ar', 'DZD', 'د.ج', ['ar', 'fr']],
  ['AD', 'Andorra', 'Andorra', 'Europe', 'ca', 'EUR', '€', ['ca', 'es', 'fr']],
  ['AO', 'Angola', 'Angola', 'Africa', 'pt', 'AOA', 'Kz', ['pt']],
  ['AG', 'Antigua and Barbuda', 'Antigua and Barbuda', 'Caribbean', 'en', 'XCD', 'EC$', ['en']],
  ['AR', 'Argentina', 'Argentina', 'Americas', 'es', 'ARS', 'AR$', ['es']],
  ['AM', 'Armenia', 'Հայաստան', 'Asia', 'hy', 'AMD', '֏', ['hy']],
  ['AT', 'Austria', 'Österreich', 'Europe', 'de', 'EUR', '€', ['de']],
  ['AZ', 'Azerbaijan', 'Azərbaycan', 'Asia', 'az', 'AZN', '₼', ['az']],
  ['BS', 'Bahamas', 'Bahamas', 'Caribbean', 'en', 'BSD', 'B$', ['en']],
  ['BH', 'Bahrain', 'البحرين', 'Middle East', 'ar', 'BHD', '.د.ب', ['ar', 'en']],
  ['BD', 'Bangladesh', 'বাংলাদেশ', 'Asia', 'bn', 'BDT', '৳', ['bn']],
  ['BB', 'Barbados', 'Barbados', 'Caribbean', 'en', 'BBD', 'Bds$', ['en']],
  ['BY', 'Belarus', 'Беларусь', 'Europe', 'be', 'BYN', 'Br', ['be', 'ru']],
  ['BE', 'Belgium', 'België / Belgique', 'Europe', 'nl', 'EUR', '€', ['nl', 'fr', 'de']],
  ['BZ', 'Belize', 'Belize', 'Americas', 'en', 'BZD', 'BZ$', ['en', 'es']],
  ['BJ', 'Benin', 'Bénin', 'Africa', 'fr', 'XOF', 'CFA', ['fr', 'yo']],
  ['BT', 'Bhutan', 'འབྲུག་ཡུལ', 'Asia', 'en', 'BTN', 'Nu.', ['en']],
  ['BO', 'Bolivia', 'Bolivia', 'Americas', 'es', 'BOB', 'Bs.', ['es', 'qu']],
  ['BA', 'Bosnia and Herzegovina', 'Bosna i Hercegovina', 'Europe', 'bs', 'BAM', 'KM', ['bs', 'hr', 'sr']],
  ['BW', 'Botswana', 'Botswana', 'Africa', 'en', 'BWP', 'P', ['en']],
  ['BN', 'Brunei', 'Brunei Darussalam', 'Asia', 'ms', 'BND', 'B$', ['ms', 'en']],
  ['BG', 'Bulgaria', 'България', 'Europe', 'bg', 'BGN', 'лв', ['bg']],
  ['BF', 'Burkina Faso', 'Burkina Faso', 'Africa', 'fr', 'XOF', 'CFA', ['fr']],
  ['BI', 'Burundi', 'Burundi', 'Africa', 'fr', 'BIF', 'FBu', ['fr', 'sw']],
  ['CV', 'Cabo Verde', 'Cabo Verde', 'Africa', 'pt', 'CVE', 'Esc', ['pt']],
  ['KH', 'Cambodia', 'កម្ពុជា', 'Asia', 'km', 'KHR', '៛', ['km']],
  ['CM', 'Cameroon', 'Cameroun', 'Africa', 'fr', 'XAF', 'FCFA', ['fr', 'en']],
  ['CF', 'Central African Republic', 'République centrafricaine', 'Africa', 'fr', 'XAF', 'FCFA', ['fr']],
  ['TD', 'Chad', 'Tchad / تشاد', 'Africa', 'fr', 'XAF', 'FCFA', ['fr', 'ar']],
  ['CL', 'Chile', 'Chile', 'Americas', 'es', 'CLP', 'CL$', ['es']],
  ['CO', 'Colombia', 'Colombia', 'Americas', 'es', 'COP', 'CO$', ['es']],
  ['KM', 'Comoros', 'جزر القمر', 'Africa', 'ar', 'KMF', 'CF', ['ar', 'fr']],
  ['CG', 'Congo', 'République du Congo', 'Africa', 'fr', 'XAF', 'FCFA', ['fr', 'ln']],
  ['CD', 'DR Congo', 'RD Congo', 'Africa', 'fr', 'CDF', 'FC', ['fr', 'ln', 'sw']],
  ['CR', 'Costa Rica', 'Costa Rica', 'Americas', 'es', 'CRC', '₡', ['es']],
  ['CI', "Côte d'Ivoire", "Côte d'Ivoire", 'Africa', 'fr', 'XOF', 'CFA', ['fr']],
  ['HR', 'Croatia', 'Hrvatska', 'Europe', 'hr', 'EUR', '€', ['hr']],
  ['CU', 'Cuba', 'Cuba', 'Caribbean', 'es', 'CUP', '₱', ['es']],
  ['CY', 'Cyprus', 'Κύπρος', 'Europe', 'el', 'EUR', '€', ['el', 'tr']],
  ['CZ', 'Czechia', 'Česko', 'Europe', 'cs', 'CZK', 'Kč', ['cs']],
  ['DK', 'Denmark', 'Danmark', 'Europe', 'da', 'DKK', 'kr', ['da']],
  ['DJ', 'Djibouti', 'Djibouti / جيبوتي', 'Africa', 'fr', 'DJF', 'Fdj', ['fr', 'ar', 'so']],
  ['DM', 'Dominica', 'Dominica', 'Caribbean', 'en', 'XCD', 'EC$', ['en']],
  ['DO', 'Dominican Republic', 'República Dominicana', 'Caribbean', 'es', 'DOP', 'RD$', ['es']],
  ['EC', 'Ecuador', 'Ecuador', 'Americas', 'es', 'USD', '$', ['es']],
  ['EG', 'Egypt', 'مصر', 'Middle East', 'ar', 'EGP', 'E£', ['ar']],
  ['SV', 'El Salvador', 'El Salvador', 'Americas', 'es', 'USD', '$', ['es']],
  ['GQ', 'Equatorial Guinea', 'Guinea Ecuatorial', 'Africa', 'es', 'XAF', 'FCFA', ['es', 'fr', 'pt']],
  ['ER', 'Eritrea', 'ኤርትራ', 'Africa', 'ti', 'ERN', 'Nfk', ['ti', 'ar']],
  ['EE', 'Estonia', 'Eesti', 'Europe', 'et', 'EUR', '€', ['et']],
  ['SZ', 'Eswatini', 'Eswatini', 'Africa', 'en', 'SZL', 'E', ['en']],
  ['ET', 'Ethiopia', 'ኢትዮጵያ', 'Africa', 'am', 'ETB', 'Br', ['am', 'om', 'ti', 'so']],
  ['FJ', 'Fiji', 'Fiji', 'Oceania', 'en', 'FJD', 'FJ$', ['en', 'hi']],
  ['FI', 'Finland', 'Suomi', 'Europe', 'fi', 'EUR', '€', ['fi', 'sv']],
  ['GA', 'Gabon', 'Gabon', 'Africa', 'fr', 'XAF', 'FCFA', ['fr']],
  ['GM', 'Gambia', 'The Gambia', 'Africa', 'en', 'GMD', 'D', ['en']],
  ['GE', 'Georgia', 'საქართველო', 'Asia', 'ka', 'GEL', '₾', ['ka']],
  ['GR', 'Greece', 'Ελλάδα', 'Europe', 'el', 'EUR', '€', ['el']],
  ['GD', 'Grenada', 'Grenada', 'Caribbean', 'en', 'XCD', 'EC$', ['en']],
  ['GT', 'Guatemala', 'Guatemala', 'Americas', 'es', 'GTQ', 'Q', ['es']],
  ['GN', 'Guinea', 'Guinée', 'Africa', 'fr', 'GNF', 'FG', ['fr']],
  ['GW', 'Guinea-Bissau', 'Guiné-Bissau', 'Africa', 'pt', 'XOF', 'CFA', ['pt']],
  ['GY', 'Guyana', 'Guyana', 'Americas', 'en', 'GYD', 'G$', ['en']],
  ['HT', 'Haiti', 'Ayiti / Haïti', 'Caribbean', 'ht', 'HTG', 'G', ['ht', 'fr']],
  ['HN', 'Honduras', 'Honduras', 'Americas', 'es', 'HNL', 'L', ['es']],
  ['HK', 'Hong Kong', '香港', 'Asia', 'zh-TW', 'HKD', 'HK$', ['zh-TW', 'en']],
  ['HU', 'Hungary', 'Magyarország', 'Europe', 'hu', 'HUF', 'Ft', ['hu']],
  ['IS', 'Iceland', 'Ísland', 'Europe', 'is', 'ISK', 'kr', ['is']],
  ['ID', 'Indonesia', 'Indonesia', 'Asia', 'id', 'IDR', 'Rp', ['id', 'jw', 'su']],
  ['IR', 'Iran', 'ایران', 'Middle East', 'fa', 'IRR', '﷼', ['fa']],
  ['IQ', 'Iraq', 'العراق', 'Middle East', 'ar', 'IQD', 'ع.د', ['ar', 'ku']],
  ['IE', 'Ireland', 'Éire / Ireland', 'Europe', 'en', 'EUR', '€', ['en', 'ga']],
  ['IL', 'Israel', 'ישראל', 'Middle East', 'he', 'ILS', '₪', ['he', 'ar']],
  ['JM', 'Jamaica', 'Jamaica', 'Caribbean', 'en', 'JMD', 'J$', ['en']],
  ['JO', 'Jordan', 'الأردن', 'Middle East', 'ar', 'JOD', 'JD', ['ar']],
  ['KZ', 'Kazakhstan', 'Қазақстан', 'Asia', 'kk', 'KZT', '₸', ['kk', 'ru']],
  ['KI', 'Kiribati', 'Kiribati', 'Oceania', 'en', 'AUD', 'A$', ['en']],
  ['KP', 'North Korea', '조선', 'Asia', 'ko', 'KPW', '₩', ['ko']],
  ['KW', 'Kuwait', 'الكويت', 'Middle East', 'ar', 'KWD', 'KD', ['ar']],
  ['KG', 'Kyrgyzstan', 'Кыргызстан', 'Asia', 'ky', 'KGS', 'с', ['ky', 'ru']],
  ['LA', 'Laos', 'ລາວ', 'Asia', 'lo', 'LAK', '₭', ['lo']],
  ['LV', 'Latvia', 'Latvija', 'Europe', 'lv', 'EUR', '€', ['lv']],
  ['LB', 'Lebanon', 'لبنان', 'Middle East', 'ar', 'LBP', 'L£', ['ar', 'fr']],
  ['LS', 'Lesotho', 'Lesotho', 'Africa', 'st', 'LSL', 'L', ['st', 'en']],
  ['LR', 'Liberia', 'Liberia', 'Africa', 'en', 'LRD', 'L$', ['en']],
  ['LY', 'Libya', 'ليبيا', 'Africa', 'ar', 'LYD', 'LD', ['ar']],
  ['LI', 'Liechtenstein', 'Liechtenstein', 'Europe', 'de', 'CHF', 'CHF', ['de']],
  ['LT', 'Lithuania', 'Lietuva', 'Europe', 'lt', 'EUR', '€', ['lt']],
  ['LU', 'Luxembourg', 'Lëtzebuerg', 'Europe', 'lb', 'EUR', '€', ['lb', 'fr', 'de']],
  ['MO', 'Macao', '澳門', 'Asia', 'zh-TW', 'MOP', 'MOP$', ['zh-TW', 'pt']],
  ['MG', 'Madagascar', 'Madagasikara', 'Africa', 'mg', 'MGA', 'Ar', ['mg', 'fr']],
  ['MW', 'Malawi', 'Malawi', 'Africa', 'ny', 'MWK', 'MK', ['ny', 'en']],
  ['MY', 'Malaysia', 'Malaysia', 'Asia', 'ms', 'MYR', 'RM', ['ms', 'en', 'zh-CN', 'ta']],
  ['MV', 'Maldives', 'ދިވެހިރާއްޖެ', 'Asia', 'dv', 'MVR', 'Rf', ['dv', 'en']],
  ['ML', 'Mali', 'Mali', 'Africa', 'fr', 'XOF', 'CFA', ['fr', 'bm']],
  ['MT', 'Malta', 'Malta', 'Europe', 'mt', 'EUR', '€', ['mt', 'en']],
  ['MH', 'Marshall Islands', 'Marshall Islands', 'Oceania', 'en', 'USD', '$', ['en']],
  ['MR', 'Mauritania', 'موريتانيا', 'Africa', 'ar', 'MRU', 'UM', ['ar', 'fr']],
  ['MU', 'Mauritius', 'Maurice', 'Africa', 'en', 'MUR', '₨', ['en', 'fr']],
  ['FM', 'Micronesia', 'Micronesia', 'Oceania', 'en', 'USD', '$', ['en']],
  ['MD', 'Moldova', 'Moldova', 'Europe', 'ro', 'MDL', 'L', ['ro']],
  ['MC', 'Monaco', 'Monaco', 'Europe', 'fr', 'EUR', '€', ['fr']],
  ['MN', 'Mongolia', 'Монгол Улс', 'Asia', 'mn', 'MNT', '₮', ['mn']],
  ['ME', 'Montenegro', 'Crna Gora', 'Europe', 'sr', 'EUR', '€', ['sr']],
  ['MA', 'Morocco', 'المغرب', 'Africa', 'ar', 'MAD', 'DH', ['ar', 'fr']],
  ['MZ', 'Mozambique', 'Moçambique', 'Africa', 'pt', 'MZN', 'MT', ['pt']],
  ['MM', 'Myanmar', 'မြန်မာ', 'Asia', 'my', 'MMK', 'K', ['my']],
  ['NA', 'Namibia', 'Namibia', 'Africa', 'en', 'NAD', 'N$', ['en', 'af']],
  ['NR', 'Nauru', 'Nauru', 'Oceania', 'en', 'AUD', 'A$', ['en']],
  ['NP', 'Nepal', 'नेपाल', 'Asia', 'ne', 'NPR', '₨', ['ne']],
  ['NL', 'Netherlands', 'Nederland', 'Europe', 'nl', 'EUR', '€', ['nl']],
  ['NZ', 'New Zealand', 'Aotearoa / New Zealand', 'Oceania', 'en', 'NZD', 'NZ$', ['en', 'mi']],
  ['NI', 'Nicaragua', 'Nicaragua', 'Americas', 'es', 'NIO', 'C$', ['es']],
  ['NE', 'Niger', 'Niger', 'Africa', 'fr', 'XOF', 'CFA', ['fr', 'ha']],
  ['MK', 'North Macedonia', 'Северна Македонија', 'Europe', 'mk', 'MKD', 'ден', ['mk', 'sq']],
  ['NO', 'Norway', 'Norge', 'Europe', 'no', 'NOK', 'kr', ['no']],
  ['OM', 'Oman', 'عُمان', 'Middle East', 'ar', 'OMR', 'ر.ع.', ['ar']],
  ['PK', 'Pakistan', 'پاکستان', 'Asia', 'ur', 'PKR', '₨', ['ur', 'pa', 'sd', 'en']],
  ['PW', 'Palau', 'Palau', 'Oceania', 'en', 'USD', '$', ['en']],
  ['PS', 'Palestine', 'فلسطين', 'Middle East', 'ar', 'ILS', '₪', ['ar']],
  ['PA', 'Panama', 'Panamá', 'Americas', 'es', 'PAB', 'B/.', ['es']],
  ['PG', 'Papua New Guinea', 'Papua New Guinea', 'Oceania', 'en', 'PGK', 'K', ['en']],
  ['PY', 'Paraguay', 'Paraguay', 'Americas', 'es', 'PYG', '₲', ['es', 'gn']],
  ['PE', 'Peru', 'Perú', 'Americas', 'es', 'PEN', 'S/', ['es', 'qu']],
  ['PH', 'Philippines', 'Pilipinas', 'Asia', 'tl', 'PHP', '₱', ['tl', 'en', 'ceb']],
  ['PL', 'Poland', 'Polska', 'Europe', 'pl', 'PLN', 'zł', ['pl']],
  ['PT', 'Portugal', 'Portugal', 'Europe', 'pt', 'EUR', '€', ['pt']],
  ['PR', 'Puerto Rico', 'Puerto Rico', 'Caribbean', 'es', 'USD', '$', ['es', 'en']],
  ['QA', 'Qatar', 'قطر', 'Middle East', 'ar', 'QAR', 'ر.ق', ['ar', 'en']],
  ['RO', 'Romania', 'România', 'Europe', 'ro', 'RON', 'lei', ['ro']],
  ['RU', 'Russia', 'Россия', 'Europe', 'ru', 'RUB', '₽', ['ru']],
  ['RW', 'Rwanda', 'Rwanda', 'Africa', 'rw', 'RWF', 'RF', ['rw', 'en', 'fr', 'sw']],
  ['KN', 'Saint Kitts and Nevis', 'Saint Kitts and Nevis', 'Caribbean', 'en', 'XCD', 'EC$', ['en']],
  ['LC', 'Saint Lucia', 'Saint Lucia', 'Caribbean', 'en', 'XCD', 'EC$', ['en']],
  ['VC', 'Saint Vincent & Grenadines', 'Saint Vincent', 'Caribbean', 'en', 'XCD', 'EC$', ['en']],
  ['WS', 'Samoa', 'Sāmoa', 'Oceania', 'sm', 'WST', 'WS$', ['sm', 'en']],
  ['SM', 'San Marino', 'San Marino', 'Europe', 'it', 'EUR', '€', ['it']],
  ['ST', 'São Tomé and Príncipe', 'São Tomé e Príncipe', 'Africa', 'pt', 'STN', 'Db', ['pt']],
  ['SN', 'Senegal', 'Sénégal', 'Africa', 'fr', 'XOF', 'CFA', ['fr']],
  ['RS', 'Serbia', 'Србија', 'Europe', 'sr', 'RSD', 'дин', ['sr']],
  ['SC', 'Seychelles', 'Seychelles', 'Africa', 'en', 'SCR', '₨', ['en', 'fr']],
  ['SL', 'Sierra Leone', 'Sierra Leone', 'Africa', 'en', 'SLE', 'Le', ['en', 'kri']],
  ['SG', 'Singapore', 'Singapore / 新加坡', 'Asia', 'en', 'SGD', 'S$', ['en', 'zh-CN', 'ms', 'ta']],
  ['SK', 'Slovakia', 'Slovensko', 'Europe', 'sk', 'EUR', '€', ['sk']],
  ['SI', 'Slovenia', 'Slovenija', 'Europe', 'sl', 'EUR', '€', ['sl']],
  ['SB', 'Solomon Islands', 'Solomon Islands', 'Oceania', 'en', 'SBD', 'SI$', ['en']],
  ['SO', 'Somalia', 'Soomaaliya', 'Africa', 'so', 'SOS', 'Sh', ['so', 'ar']],
  ['SS', 'South Sudan', 'South Sudan', 'Africa', 'en', 'SSP', '£', ['en', 'ar']],
  ['LK', 'Sri Lanka', 'ශ්‍රී ලංකාව', 'Asia', 'si', 'LKR', 'Rs', ['si', 'ta', 'en']],
  ['SD', 'Sudan', 'السودان', 'Africa', 'ar', 'SDG', 'ج.س', ['ar']],
  ['SR', 'Suriname', 'Suriname', 'Americas', 'nl', 'SRD', 'SR$', ['nl']],
  ['SE', 'Sweden', 'Sverige', 'Europe', 'sv', 'SEK', 'kr', ['sv']],
  ['CH', 'Switzerland', 'Schweiz / Suisse', 'Europe', 'de', 'CHF', 'CHF', ['de', 'fr', 'it']],
  ['SY', 'Syria', 'سوريا', 'Middle East', 'ar', 'SYP', '£S', ['ar']],
  ['TW', 'Taiwan', '台灣', 'Asia', 'zh-TW', 'TWD', 'NT$', ['zh-TW']],
  ['TJ', 'Tajikistan', 'Тоҷикистон', 'Asia', 'tg', 'TJS', 'SM', ['tg', 'ru']],
  ['TZ', 'Tanzania', 'Tanzania', 'Africa', 'sw', 'TZS', 'TSh', ['sw', 'en']],
  ['TH', 'Thailand', 'ประเทศไทย', 'Asia', 'th', 'THB', '฿', ['th']],
  ['TL', 'Timor-Leste', 'Timor-Leste', 'Asia', 'pt', 'USD', '$', ['pt']],
  ['TG', 'Togo', 'Togo', 'Africa', 'fr', 'XOF', 'CFA', ['fr', 'ee']],
  ['TO', 'Tonga', 'Tonga', 'Oceania', 'en', 'TOP', 'T$', ['en']],
  ['TT', 'Trinidad and Tobago', 'Trinidad and Tobago', 'Caribbean', 'en', 'TTD', 'TT$', ['en']],
  ['TN', 'Tunisia', 'تونس', 'Africa', 'ar', 'TND', 'د.ت', ['ar', 'fr']],
  ['TR', 'Turkey', 'Türkiye', 'Middle East', 'tr', 'TRY', '₺', ['tr']],
  ['TM', 'Turkmenistan', 'Türkmenistan', 'Asia', 'tk', 'TMT', 'm', ['tk']],
  ['TV', 'Tuvalu', 'Tuvalu', 'Oceania', 'en', 'AUD', 'A$', ['en']],
  ['UG', 'Uganda', 'Uganda', 'Africa', 'en', 'UGX', 'USh', ['en', 'sw', 'lg']],
  ['UA', 'Ukraine', 'Україна', 'Europe', 'uk', 'UAH', '₴', ['uk']],
  ['UY', 'Uruguay', 'Uruguay', 'Americas', 'es', 'UYU', '$U', ['es']],
  ['UZ', 'Uzbekistan', "O'zbekiston", 'Asia', 'uz', 'UZS', 'soʻm', ['uz']],
  ['VU', 'Vanuatu', 'Vanuatu', 'Oceania', 'en', 'VUV', 'VT', ['en', 'fr']],
  ['VA', 'Vatican City', 'Città del Vaticano', 'Europe', 'it', 'EUR', '€', ['it', 'la']],
  ['VE', 'Venezuela', 'Venezuela', 'Americas', 'es', 'VES', 'Bs.S', ['es']],
  ['VN', 'Vietnam', 'Việt Nam', 'Asia', 'vi', 'VND', '₫', ['vi']],
  ['YE', 'Yemen', 'اليمن', 'Middle East', 'ar', 'YER', '﷼', ['ar']],
  ['ZM', 'Zambia', 'Zambia', 'Africa', 'en', 'ZMW', 'ZK', ['en']],
  ['ZW', 'Zimbabwe', 'Zimbabwe', 'Africa', 'en', 'USD', '$', ['en', 'sn']],
  ['XK', 'Kosovo', 'Kosova', 'Europe', 'sq', 'EUR', '€', ['sq', 'sr']],
];

export const WORLD_COUNTRIES: CountrySpec[] = COUNTRY_ROWS.map(
  ([code, name, nativeName, region, defaultLang, currency, currencySymbol, languages]) => ({
    code,
    name,
    nativeName,
    region,
    defaultLang,
    languages: languages || [defaultLang],
    currency,
    currencySymbol,
  })
);

export const COUNTRY_BY_CODE: Record<string, CountrySpec> = Object.fromEntries(
  WORLD_COUNTRIES.map((c) => [c.code, c])
);

export const WORLD_LANGUAGES: LanguageSpec[] = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'es', name: 'Spanish', nativeName: 'Español' },
  { code: 'fr', name: 'French', nativeName: 'Français' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', rtl: true },
  { code: 'zh-CN', name: 'Chinese (Simplified)', nativeName: '简体中文' },
  { code: 'zh-TW', name: 'Chinese (Traditional)', nativeName: '繁體中文' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'de', name: 'German', nativeName: 'Deutsch' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語' },
  { code: 'ko', name: 'Korean', nativeName: '한국어' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский' },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe' },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands' },
  { code: 'ak', name: 'Twi / Akan', nativeName: 'Twi (Akan)' },
  { code: 'gaa', name: 'Ga (Ghana)', nativeName: 'Gã' },
  { code: 'sw', name: 'Swahili', nativeName: 'Kiswahili' },
  { code: 'yo', name: 'Yoruba', nativeName: 'Yorùbá' },
  { code: 'ig', name: 'Igbo', nativeName: 'Asụsụ Igbo' },
  { code: 'ha', name: 'Hausa', nativeName: 'Hausa' },
  { code: 'am', name: 'Amharic', nativeName: 'አማርኛ' },
  { code: 'so', name: 'Somali', nativeName: 'Soomaali' },
  { code: 'zu', name: 'Zulu', nativeName: 'isiZulu' },
  { code: 'xh', name: 'Xhosa', nativeName: 'isiXhosa' },
  { code: 'af', name: 'Afrikaans', nativeName: 'Afrikaans' },
  { code: 'ee', name: 'Ewe', nativeName: 'Eʋegbe' },
  { code: 'rw', name: 'Kinyarwanda', nativeName: 'Ikinyarwanda' },
  { code: 'sn', name: 'Shona', nativeName: 'chiShona' },
  { code: 'lg', name: 'Luganda', nativeName: 'Luganda' },
  { code: 'ln', name: 'Lingala', nativeName: 'Lingála' },
  { code: 'mg', name: 'Malagasy', nativeName: 'Malagasy' },
  { code: 'ny', name: 'Chichewa', nativeName: 'Chichewa' },
  { code: 'st', name: 'Sesotho', nativeName: 'Sesotho' },
  { code: 'om', name: 'Oromo', nativeName: 'Afaan Oromoo' },
  { code: 'ti', name: 'Tigrinya', nativeName: 'ትግርኛ' },
  { code: 'bm', name: 'Bambara', nativeName: 'Bamanankan' },
  { code: 'kri', name: 'Krio', nativeName: 'Krio' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', rtl: true },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം' },
  { code: 'si', name: 'Sinhala', nativeName: 'සිංහල' },
  { code: 'ne', name: 'Nepali', nativeName: 'नेपाली' },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia' },
  { code: 'ms', name: 'Malay', nativeName: 'Bahasa Melayu' },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt' },
  { code: 'th', name: 'Thai', nativeName: 'ไทย' },
  { code: 'tl', name: 'Filipino / Tagalog', nativeName: 'Filipino' },
  { code: 'ceb', name: 'Cebuano', nativeName: 'Cebuano' },
  { code: 'jw', name: 'Javanese', nativeName: 'Basa Jawa' },
  { code: 'su', name: 'Sundanese', nativeName: 'Basa Sunda' },
  { code: 'km', name: 'Khmer', nativeName: 'ខ្មែរ' },
  { code: 'my', name: 'Burmese', nativeName: 'မြန်မာဘာသာ' },
  { code: 'lo', name: 'Lao', nativeName: 'ລາວ' },
  { code: 'he', name: 'Hebrew', nativeName: 'עברית', rtl: true },
  { code: 'fa', name: 'Persian / Farsi', nativeName: 'فارسی', rtl: true },
  { code: 'ps', name: 'Pashto', nativeName: 'پښتو', rtl: true },
  { code: 'sd', name: 'Sindhi', nativeName: 'سنڌي', rtl: true },
  { code: 'ku', name: 'Kurdish', nativeName: 'Kurdî', rtl: true },
  { code: 'dv', name: 'Dhivehi', nativeName: 'ދިވެހި', rtl: true },
  { code: 'pl', name: 'Polish', nativeName: 'Polski' },
  { code: 'uk', name: 'Ukrainian', nativeName: 'Українська' },
  { code: 'ro', name: 'Romanian', nativeName: 'Română' },
  { code: 'el', name: 'Greek', nativeName: 'Ελληνικά' },
  { code: 'cs', name: 'Czech', nativeName: 'Čeština' },
  { code: 'hu', name: 'Hungarian', nativeName: 'Magyar' },
  { code: 'sv', name: 'Swedish', nativeName: 'Svenska' },
  { code: 'no', name: 'Norwegian', nativeName: 'Norsk' },
  { code: 'da', name: 'Danish', nativeName: 'Dansk' },
  { code: 'fi', name: 'Finnish', nativeName: 'Suomi' },
  { code: 'bg', name: 'Bulgarian', nativeName: 'Български' },
  { code: 'hr', name: 'Croatian', nativeName: 'Hrvatski' },
  { code: 'sr', name: 'Serbian', nativeName: 'Српски' },
  { code: 'bs', name: 'Bosnian', nativeName: 'Bosanski' },
  { code: 'sk', name: 'Slovak', nativeName: 'Slovenčina' },
  { code: 'sl', name: 'Slovenian', nativeName: 'Slovenščina' },
  { code: 'lt', name: 'Lithuanian', nativeName: 'Lietuvių' },
  { code: 'lv', name: 'Latvian', nativeName: 'Latviešu' },
  { code: 'et', name: 'Estonian', nativeName: 'Eesti' },
  { code: 'sq', name: 'Albanian', nativeName: 'Shqip' },
  { code: 'mk', name: 'Macedonian', nativeName: 'Македонски' },
  { code: 'be', name: 'Belarusian', nativeName: 'Беларуская' },
  { code: 'is', name: 'Icelandic', nativeName: 'Íslenska' },
  { code: 'ga', name: 'Irish', nativeName: 'Gaeilge' },
  { code: 'cy', name: 'Welsh', nativeName: 'Cymraeg' },
  { code: 'mt', name: 'Maltese', nativeName: 'Malti' },
  { code: 'lb', name: 'Luxembourgish', nativeName: 'Lëtzebuergesch' },
  { code: 'ca', name: 'Catalan', nativeName: 'Català' },
  { code: 'eu', name: 'Basque', nativeName: 'Euskara' },
  { code: 'gl', name: 'Galician', nativeName: 'Galego' },
  { code: 'ka', name: 'Georgian', nativeName: 'ქართული' },
  { code: 'hy', name: 'Armenian', nativeName: 'Հայերեն' },
  { code: 'az', name: 'Azerbaijani', nativeName: 'Azərbaycan' },
  { code: 'kk', name: 'Kazakh', nativeName: 'Қазақша' },
  { code: 'uz', name: 'Uzbek', nativeName: "O'zbek" },
  { code: 'ky', name: 'Kyrgyz', nativeName: 'Кыргызча' },
  { code: 'tg', name: 'Tajik', nativeName: 'Тоҷикӣ' },
  { code: 'tk', name: 'Turkmen', nativeName: 'Türkmen' },
  { code: 'mn', name: 'Mongolian', nativeName: 'Монгол' },
  { code: 'ht', name: 'Haitian Creole', nativeName: 'Kreyòl Ayisyen' },
  { code: 'qu', name: 'Quechua', nativeName: 'Runasimi' },
  { code: 'gn', name: 'Guarani', nativeName: 'Avañeʼẽ' },
  { code: 'mi', name: 'Maori', nativeName: 'Te Reo Māori' },
  { code: 'sm', name: 'Samoan', nativeName: 'Gagana Sāmoa' },
  { code: 'la', name: 'Latin', nativeName: 'Latina' },
];

export const LANGUAGE_BY_CODE: Record<string, LanguageSpec> = Object.fromEntries(
  WORLD_LANGUAGES.map((l) => [l.code, l])
);

// Comprehensive fallback FX rates (relative to 1 USD), automatically refreshed live from /api/v1/i18n/rates
export const FALLBACK_FX_RATES: Record<string, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  GHS: 11.9,
  NGN: 1370,
  CAD: 1.38,
  AUD: 1.54,
  NZD: 1.68,
  JPY: 160,
  CNY: 7.25,
  HKD: 7.8,
  TWD: 32.5,
  KRW: 1390,
  INR: 84.5,
  PKR: 278,
  BDT: 119.5,
  LKR: 295,
  NPR: 135,
  BRL: 5.75,
  MXN: 20.1,
  ARS: 1010,
  COP: 4350,
  CLP: 970,
  PEN: 3.76,
  UYU: 42,
  ZAR: 18.1,
  KES: 129,
  TZS: 2650,
  UGX: 3680,
  RWF: 1370,
  ETB: 124,
  EGP: 49.5,
  MAD: 9.95,
  DZD: 134,
  TND: 3.12,
  XOF: 605,
  XAF: 605,
  AED: 3.67,
  SAR: 3.75,
  QAR: 3.64,
  KWD: 0.31,
  BHD: 0.38,
  OMR: 0.38,
  JOD: 0.71,
  ILS: 3.7,
  TRY: 34.5,
  CHF: 0.88,
  SEK: 10.7,
  NOK: 11.0,
  DKK: 6.88,
  PLN: 4.02,
  CZK: 23.4,
  HUF: 382,
  RON: 4.6,
  BGN: 1.8,
  UAH: 41.5,
  RUB: 98,
  SGD: 1.34,
  MYR: 4.45,
  IDR: 15850,
  THB: 34.6,
  VND: 25400,
  PHP: 58.6,
  JMD: 158,
  TTD: 6.78,
  DOP: 60.3,
  HTG: 131,
  XCD: 2.7,
  BBD: 2.0,
  BSD: 1.0,
  ZMW: 27.5,
  BWP: 13.5,
  NAD: 18.1,
  MUR: 46.2,
  MZN: 63.8,
  AOA: 912,
  CDF: 2850,
  GNF: 8600,
  SLE: 22.5,
  LRD: 192,
  GMD: 71,
  MGA: 4650,
  MWK: 1735,
  GEL: 2.74,
  AMD: 388,
  AZN: 1.7,
  KZT: 495,
  UZS: 12800,
  MNT: 3400,
  KHR: 4060,
  MMK: 2100,
  LAK: 21900,
  FJD: 2.26,
  PGK: 3.95,
  ISK: 138,
  ALL: 92,
  RSD: 108,
  BAM: 1.8,
  MKD: 56.7,
  MDL: 18.1,
  BYN: 3.28,
  CRC: 512,
  GTQ: 7.72,
  HNL: 25.2,
  NIO: 36.8,
  PYG: 7800,
  BOB: 6.91,
  GYD: 209,
  SRD: 35,
  PAB: 1,
  VES: 46,
  CUP: 24,
  BZD: 2,
};

export const ZERO_DECIMAL_CURRENCIES = new Set([
  'JPY',
  'KRW',
  'VND',
  'IDR',
  'CLP',
  'PYG',
  'UGX',
  'RWF',
  'TZS',
  'XOF',
  'XAF',
  'GNF',
  'KMF',
  'BIF',
  'DJF',
  'VUV',
  'MGA',
  'IRR',
  'IQD',
  'LBP',
  'LAK',
  'KHR',
  'MMK',
  'MNT',
  'UZS',
  'COP',
  'NGN',
  'HUF',
  'ISK',
  'PKR',
]);

export function formatLocalizedPrice(
  usdAmount: number,
  country: CountrySpec,
  rates: Record<string, number>
): string {
  if (!Number.isFinite(usdAmount)) return '$0.00';
  if (country.currency === 'USD') {
    return `$${usdAmount.toFixed(2)}`;
  }
  const rate = rates[country.currency] || FALLBACK_FX_RATES[country.currency] || 1;
  const converted = usdAmount * rate;
  const isZeroDec = ZERO_DECIMAL_CURRENCIES.has(country.currency) || converted >= 1000;
  const formatted = isZeroDec
    ? Math.round(converted).toLocaleString('en-US')
    : converted.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${country.currencySymbol}${formatted}`;
}

export function resolveCountry(code?: string | null): CountrySpec {
  const cc = String(code || 'US').trim().toUpperCase();
  return COUNTRY_BY_CODE[cc] || COUNTRY_BY_CODE.US;
}

const LANGUAGE_ALIAS_MAP: Record<string, string> = {
  tw: 'ak',
  twi: 'ak',
  akan: 'ak',
  asante: 'ak',
  fante: 'ak',
  'gã': 'gaa',
  'ga (ghana)': 'gaa',
  ewe: 'ee',
  zh: 'zh-CN',
  'zh-hans': 'zh-CN',
  'zh-cn': 'zh-CN',
  chinese: 'zh-CN',
  mandarin: 'zh-CN',
  'zh-hant': 'zh-TW',
  'zh-hk': 'zh-TW',
  'zh-tw': 'zh-TW',
  cantonese: 'zh-TW',
  farsi: 'fa',
  persian: 'fa',
  tagalog: 'tl',
  filipino: 'tl',
  hebrew: 'he',
  iw: 'he',
  kiswahili: 'sw',
  espanol: 'es',
  'español': 'es',
  francais: 'fr',
  'français': 'fr',
  portugues: 'pt',
  'português': 'pt',
  deutsch: 'de',
  italiano: 'it',
  nederlands: 'nl',
  turkce: 'tr',
  'türkçe': 'tr',
  polski: 'pl',
  svenska: 'sv',
  norsk: 'no',
  dansk: 'da',
  suomi: 'fi',
  tieng: 'vi',
  bahasa: 'id',
  kreyol: 'ht',
  creole: 'ht',
};

export function findLanguageStrict(input?: string | null): LanguageSpec | null {
  const raw = String(input || '').trim();
  if (!raw) return null;
  if (LANGUAGE_BY_CODE[raw]) return LANGUAGE_BY_CODE[raw];
  const lower = raw.toLowerCase();
  // Strip parenthetical labels e.g. "French (Français)" or "Twi / Akan (Twi)"
  const primaryToken = lower.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  if (LANGUAGE_BY_CODE[lower]) return LANGUAGE_BY_CODE[lower];
  if (LANGUAGE_ALIAS_MAP[lower] && LANGUAGE_BY_CODE[LANGUAGE_ALIAS_MAP[lower]]) {
    return LANGUAGE_BY_CODE[LANGUAGE_ALIAS_MAP[lower]];
  }
  if (LANGUAGE_ALIAS_MAP[primaryToken] && LANGUAGE_BY_CODE[LANGUAGE_ALIAS_MAP[primaryToken]]) {
    return LANGUAGE_BY_CODE[LANGUAGE_ALIAS_MAP[primaryToken]];
  }
  // Exact match on English name, native name, or slash-separated segment
  for (const lang of WORLD_LANGUAGES) {
    const nameL = lang.name.toLowerCase();
    const nativeL = lang.nativeName.toLowerCase();
    if (nameL === lower || nativeL === lower || nameL === primaryToken || nativeL === primaryToken) {
      return lang;
    }
    const parts = nameL.split(/\s*[/,]\s*/);
    if (parts.includes(lower) || parts.includes(primaryToken)) {
      return lang;
    }
  }
  const base = lower.split(/[-_\s]/)[0];
  if (base && LANGUAGE_BY_CODE[base]) return LANGUAGE_BY_CODE[base];
  if (base && LANGUAGE_ALIAS_MAP[base] && LANGUAGE_BY_CODE[LANGUAGE_ALIAS_MAP[base]]) {
    return LANGUAGE_BY_CODE[LANGUAGE_ALIAS_MAP[base]];
  }
  return null;
}

export function resolveLanguage(code?: string | null): LanguageSpec {
  return findLanguageStrict(code) || LANGUAGE_BY_CODE.en;
}

export function resolveNoctisTargetLanguage(question: string, chosen?: string): LanguageSpec {
  const named = question.match(
    /\b(?:speak|answer|respond|reply|write|teach|instruct|explain|lesson|say|talk|translate)\b[\s\S]{0,70}?\b(?:in|into|en|auf|em)\s+([A-Za-zÀ-ÿ\u0100-\u024F][A-Za-zÀ-ÿ\u0100-\u024F'’\-/]*)/i,
  );
  const raw = (named?.[1] || '').replace(/\b(?:please|for me|now)\b/gi, '').trim();
  if (raw) {
    const detected = findLanguageStrict(raw);
    if (detected) return detected;
  }
  return resolveLanguage(chosen || 'en');
}

const NON_LATIN_SCRIPT_REGEX: Partial<Record<string, RegExp>> = {
  ar: /[\u0600-\u06FF]/g,
  fa: /[\u0600-\u06FF]/g,
  ur: /[\u0600-\u06FF]/g,
  ps: /[\u0600-\u06FF]/g,
  sd: /[\u0600-\u06FF]/g,
  ku: /[\u0600-\u06FF]/g,
  he: /[\u0590-\u05FF]/g,
  dv: /[\u0780-\u07BF]/g,
  'zh-CN': /[\u4E00-\u9FFF]/g,
  'zh-TW': /[\u4E00-\u9FFF]/g,
  ja: /[\u3040-\u30FF\u4E00-\u9FFF]/g,
  ko: /[\uAC00-\uD7AF\u1100-\u11FF]/g,
  hi: /[\u0900-\u097F]/g,
  mr: /[\u0900-\u097F]/g,
  ne: /[\u0900-\u097F]/g,
  bn: /[\u0980-\u09FF]/g,
  pa: /[\u0A00-\u0A7F]/g,
  gu: /[\u0A80-\u0AFF]/g,
  ta: /[\u0B80-\u0BFF]/g,
  te: /[\u0C00-\u0C7F]/g,
  kn: /[\u0C80-\u0CFF]/g,
  ml: /[\u0D00-\u0D7F]/g,
  si: /[\u0D80-\u0DFF]/g,
  th: /[\u0E00-\u0E7F]/g,
  lo: /[\u0E80-\u0EFF]/g,
  km: /[\u1780-\u17FF]/g,
  my: /[\u1000-\u109F]/g,
  ru: /[\u0400-\u04FF]/g,
  uk: /[\u0400-\u04FF]/g,
  bg: /[\u0400-\u04FF]/g,
  sr: /[\u0400-\u04FF]/g,
  mk: /[\u0400-\u04FF]/g,
  be: /[\u0400-\u04FF]/g,
  kk: /[\u0400-\u04FF]/g,
  ky: /[\u0400-\u04FF]/g,
  tg: /[\u0400-\u04FF]/g,
  mn: /[\u0400-\u04FF]/g,
  el: /[\u0370-\u03FF]/g,
  ka: /[\u10A0-\u10FF]/g,
  hy: /[\u0530-\u058F]/g,
  am: /[\u1200-\u137F]/g,
  ti: /[\u1200-\u137F]/g,
};

export function replyNeedsTranslationToTarget(visibleBody: string, targetLang: LanguageSpec): boolean {
  if (!visibleBody || targetLang.code === 'en') return false;
  const proseOnly = visibleBody
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]+`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .trim();
  if (proseOnly.length < 24) return false;

  const scriptRe = NON_LATIN_SCRIPT_REGEX[targetLang.code];
  if (scriptRe) {
    const scriptHits = (proseOnly.match(scriptRe) || []).length;
    const latinHits = (proseOnly.match(/[A-Za-z]/g) || []).length;
    return scriptHits < 12 && latinHits >= 30;
  }

  const deterministicEnglishMarker =
    /\b(?:Smart\s+Auto-Router|Automatically\s+selected|Audit\s+ID:|Verification\s+State:|Deterministic\s+(?:Verification|Audit)|Operation-Aware\s+Execution|Deliverable\s+Completeness\s+Gate|Trust\s+Boundary\s*&\s*Independent|Verified\s+Execution\s+Synthesis|Claim\s+standing:|SIMPSONS_PARADOX_CONFIRMED|Executive\s+Summary|Clinical\s+Assessment|Key\s+Findings|Put-Call\s+Parity\s+Verification|Quantitative\s+Finance|Statistical\s+Inference)\b/i.test(
      visibleBody,
    );
  const words = proseOnly.toLowerCase().match(/\b[a-z]{2,}\b/g) || [];
  if (words.length < 10) return deterministicEnglishMarker;
  const engStops = new Set([
    'the', 'and', 'that', 'this', 'with', 'from', 'have', 'were', 'been', 'which',
    'their', 'there', 'would', 'could', 'should', 'because', 'therefore', 'however',
    'between', 'overall', 'treatment', 'survival', 'conclusion', 'verified', 'computed',
  ]);
  let engCount = 0;
  for (const w of words) if (engStops.has(w)) engCount += 1;
  const ratio = engCount / words.length;
  return deterministicEnglishMarker || ratio >= 0.11;
}

export function isValidCountrySlug(seg: string): boolean {
  const up = String(seg || '').toUpperCase();
  return /^[A-Z]{2}$/.test(up) && Boolean(COUNTRY_BY_CODE[up]);
}

export function isValidLanguageSlug(seg: string): boolean {
  const s = String(seg || '').trim();
  if (LANGUAGE_BY_CODE[s]) return true;
  const lower = s.toLowerCase();
  return Boolean(
    LANGUAGE_BY_CODE[lower] ||
      lower === 'zh-cn' ||
      lower === 'zh-tw'
  );
}
