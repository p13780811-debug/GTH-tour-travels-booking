import {uniqueDestinationRow,validatedCountry} from "./country";

// Pinned ISO 3166-1 alpha-2 assignments (pycountry 24.6.1) with English
// CLDR labels (Babel 2.18.0) and explicit ISO/common-name aliases.
// No network, locale-dependent lookup, city-name lookup or private credentials.
// Each fallback still requires the exact original stored country AND code.
const ISO_NAMES=`AD|Andorra|Principality of Andorra
AE|United Arab Emirates
AF|Afghanistan|Islamic Republic of Afghanistan
AG|Antigua & Barbuda|Antigua and Barbuda
AI|Anguilla
AL|Albania|Republic of Albania
AM|Armenia|Republic of Armenia
AO|Angola|Republic of Angola
AQ|Antarctica
AR|Argentina|Argentine Republic
AS|American Samoa
AT|Austria|Republic of Austria
AU|Australia
AW|Aruba
AX|Åland Islands
AZ|Azerbaijan|Republic of Azerbaijan
BA|Bosnia & Herzegovina|Bosnia and Herzegovina|Republic of Bosnia and Herzegovina
BB|Barbados
BD|Bangladesh|People's Republic of Bangladesh
BE|Belgium|Kingdom of Belgium
BF|Burkina Faso
BG|Bulgaria|Republic of Bulgaria
BH|Bahrain|Kingdom of Bahrain
BI|Burundi|Republic of Burundi
BJ|Benin|Republic of Benin
BL|St. Barthélemy|Saint Barthélemy
BM|Bermuda
BN|Brunei|Brunei Darussalam
BO|Bolivia|Bolivia, Plurinational State of|Plurinational State of Bolivia
BQ|Caribbean Netherlands|Bonaire, Sint Eustatius and Saba
BR|Brazil|Federative Republic of Brazil
BS|Bahamas|Commonwealth of the Bahamas
BT|Bhutan|Kingdom of Bhutan
BV|Bouvet Island
BW|Botswana|Republic of Botswana
BY|Belarus|Republic of Belarus
BZ|Belize
CA|Canada
CC|Cocos (Keeling) Islands
CD|Congo - Kinshasa|Congo, The Democratic Republic of the|Democratic Republic of the Congo
CF|Central African Republic
CG|Congo - Brazzaville|Congo|Republic of the Congo
CH|Switzerland|Swiss Confederation
CI|Côte d’Ivoire|Côte d'Ivoire|Republic of Côte d'Ivoire|Ivory Coast
CK|Cook Islands
CL|Chile|Republic of Chile
CM|Cameroon|Republic of Cameroon
CN|China|People's Republic of China
CO|Colombia|Republic of Colombia
CR|Costa Rica|Republic of Costa Rica
CU|Cuba|Republic of Cuba
CV|Cape Verde|Cabo Verde|Republic of Cabo Verde
CW|Curaçao
CX|Christmas Island
CY|Cyprus|Republic of Cyprus
CZ|Czechia|Czech Republic
DE|Germany|Federal Republic of Germany
DJ|Djibouti|Republic of Djibouti
DK|Denmark|Kingdom of Denmark
DM|Dominica|Commonwealth of Dominica
DO|Dominican Republic
DZ|Algeria|People's Democratic Republic of Algeria
EC|Ecuador|Republic of Ecuador
EE|Estonia|Republic of Estonia
EG|Egypt|Arab Republic of Egypt
EH|Western Sahara
ER|Eritrea|the State of Eritrea
ES|Spain|Kingdom of Spain
ET|Ethiopia|Federal Democratic Republic of Ethiopia
FI|Finland|Republic of Finland
FJ|Fiji|Republic of Fiji
FK|Falkland Islands|Falkland Islands (Malvinas)
FM|Micronesia|Micronesia, Federated States of|Federated States of Micronesia
FO|Faroe Islands
FR|France|French Republic
GA|Gabon|Gabonese Republic
GB|United Kingdom|United Kingdom of Great Britain and Northern Ireland
GD|Grenada
GE|Georgia
GF|French Guiana
GG|Guernsey
GH|Ghana|Republic of Ghana
GI|Gibraltar
GL|Greenland
GM|Gambia|Republic of the Gambia
GN|Guinea|Republic of Guinea
GP|Guadeloupe
GQ|Equatorial Guinea|Republic of Equatorial Guinea
GR|Greece|Hellenic Republic
GS|South Georgia & South Sandwich Islands|South Georgia and the South Sandwich Islands
GT|Guatemala|Republic of Guatemala
GU|Guam
GW|Guinea-Bissau|Republic of Guinea-Bissau
GY|Guyana|Republic of Guyana
HK|Hong Kong SAR China|Hong Kong|Hong Kong Special Administrative Region of China
HM|Heard & McDonald Islands|Heard Island and McDonald Islands
HN|Honduras|Republic of Honduras
HR|Croatia|Republic of Croatia
HT|Haiti|Republic of Haiti
HU|Hungary
ID|Indonesia|Republic of Indonesia
IE|Ireland
IL|Israel|State of Israel
IM|Isle of Man
IN|India|Republic of India
IO|British Indian Ocean Territory
IQ|Iraq|Republic of Iraq
IR|Iran|Iran, Islamic Republic of|Islamic Republic of Iran
IS|Iceland|Republic of Iceland
IT|Italy|Italian Republic
JE|Jersey
JM|Jamaica
JO|Jordan|Hashemite Kingdom of Jordan
JP|Japan
KE|Kenya|Republic of Kenya
KG|Kyrgyzstan|Kyrgyz Republic
KH|Cambodia|Kingdom of Cambodia
KI|Kiribati|Republic of Kiribati
KM|Comoros|Union of the Comoros
KN|St. Kitts & Nevis|Saint Kitts and Nevis
KP|North Korea|Korea, Democratic People's Republic of|Democratic People's Republic of Korea
KR|South Korea|Korea, Republic of|Republic of Korea
KW|Kuwait|State of Kuwait
KY|Cayman Islands
KZ|Kazakhstan|Republic of Kazakhstan
LA|Laos|Lao People's Democratic Republic
LB|Lebanon|Lebanese Republic
LC|St. Lucia|Saint Lucia
LI|Liechtenstein|Principality of Liechtenstein
LK|Sri Lanka|Democratic Socialist Republic of Sri Lanka
LR|Liberia|Republic of Liberia
LS|Lesotho|Kingdom of Lesotho
LT|Lithuania|Republic of Lithuania
LU|Luxembourg|Grand Duchy of Luxembourg
LV|Latvia|Republic of Latvia
LY|Libya
MA|Morocco|Kingdom of Morocco
MC|Monaco|Principality of Monaco
MD|Moldova|Moldova, Republic of|Republic of Moldova
ME|Montenegro
MF|St. Martin|Saint Martin (French part)
MG|Madagascar|Republic of Madagascar
MH|Marshall Islands|Republic of the Marshall Islands
MK|North Macedonia|Republic of North Macedonia
ML|Mali|Republic of Mali
MM|Myanmar (Burma)|Myanmar|Republic of Myanmar|Burma
MN|Mongolia
MO|Macao SAR China|Macao|Macao Special Administrative Region of China|Macau
MP|Northern Mariana Islands|Commonwealth of the Northern Mariana Islands
MQ|Martinique
MR|Mauritania|Islamic Republic of Mauritania
MS|Montserrat
MT|Malta|Republic of Malta
MU|Mauritius|Republic of Mauritius
MV|Maldives|Republic of Maldives
MW|Malawi|Republic of Malawi
MX|Mexico|United Mexican States
MY|Malaysia
MZ|Mozambique|Republic of Mozambique
NA|Namibia|Republic of Namibia
NC|New Caledonia
NE|Niger|Republic of the Niger
NF|Norfolk Island
NG|Nigeria|Federal Republic of Nigeria
NI|Nicaragua|Republic of Nicaragua
NL|Netherlands|Kingdom of the Netherlands
NO|Norway|Kingdom of Norway
NP|Nepal|Federal Democratic Republic of Nepal
NR|Nauru|Republic of Nauru
NU|Niue
NZ|New Zealand
OM|Oman|Sultanate of Oman
PA|Panama|Republic of Panama
PE|Peru|Republic of Peru
PF|French Polynesia
PG|Papua New Guinea|Independent State of Papua New Guinea
PH|Philippines|Republic of the Philippines
PK|Pakistan|Islamic Republic of Pakistan
PL|Poland|Republic of Poland
PM|St. Pierre & Miquelon|Saint Pierre and Miquelon
PN|Pitcairn Islands|Pitcairn
PR|Puerto Rico
PS|Palestinian Territories|Palestine, State of|the State of Palestine|Palestine
PT|Portugal|Portuguese Republic
PW|Palau|Republic of Palau
PY|Paraguay|Republic of Paraguay
QA|Qatar|State of Qatar
RE|Réunion
RO|Romania
RS|Serbia|Republic of Serbia
RU|Russia|Russian Federation
RW|Rwanda|Rwandese Republic
SA|Saudi Arabia|Kingdom of Saudi Arabia
SB|Solomon Islands
SC|Seychelles|Republic of Seychelles
SD|Sudan|Republic of the Sudan
SE|Sweden|Kingdom of Sweden
SG|Singapore|Republic of Singapore
SH|St. Helena|Saint Helena, Ascension and Tristan da Cunha
SI|Slovenia|Republic of Slovenia
SJ|Svalbard & Jan Mayen|Svalbard and Jan Mayen
SK|Slovakia|Slovak Republic
SL|Sierra Leone|Republic of Sierra Leone
SM|San Marino|Republic of San Marino
SN|Senegal|Republic of Senegal
SO|Somalia|Federal Republic of Somalia
SR|Suriname|Republic of Suriname
SS|South Sudan|Republic of South Sudan
ST|São Tomé & Príncipe|Sao Tome and Principe|Democratic Republic of Sao Tome and Principe
SV|El Salvador|Republic of El Salvador
SX|Sint Maarten|Sint Maarten (Dutch part)
SY|Syria|Syrian Arab Republic
SZ|Eswatini|Kingdom of Eswatini|Swaziland
TC|Turks & Caicos Islands|Turks and Caicos Islands
TD|Chad|Republic of Chad
TF|French Southern Territories
TG|Togo|Togolese Republic
TH|Thailand|Kingdom of Thailand
TJ|Tajikistan|Republic of Tajikistan
TK|Tokelau
TL|Timor-Leste|Democratic Republic of Timor-Leste|East Timor
TM|Turkmenistan
TN|Tunisia|Republic of Tunisia
TO|Tonga|Kingdom of Tonga
TR|Türkiye|Republic of Türkiye|Turkey
TT|Trinidad & Tobago|Trinidad and Tobago|Republic of Trinidad and Tobago
TV|Tuvalu
TW|Taiwan|Taiwan, Province of China
TZ|Tanzania|Tanzania, United Republic of|United Republic of Tanzania
UA|Ukraine
UG|Uganda|Republic of Uganda
UM|U.S. Outlying Islands|United States Minor Outlying Islands
US|United States|United States of America
UY|Uruguay|Eastern Republic of Uruguay
UZ|Uzbekistan|Republic of Uzbekistan
VA|Vatican City|Holy See (Vatican City State)|Holy See
VC|St. Vincent & Grenadines|Saint Vincent and the Grenadines
VE|Venezuela|Venezuela, Bolivarian Republic of|Bolivarian Republic of Venezuela
VG|British Virgin Islands|Virgin Islands, British
VI|U.S. Virgin Islands|Virgin Islands, U.S.|Virgin Islands of the United States
VN|Vietnam|Viet Nam|Socialist Republic of Viet Nam
VU|Vanuatu|Republic of Vanuatu
WF|Wallis & Futuna|Wallis and Futuna
WS|Samoa|Independent State of Samoa
YE|Yemen|Republic of Yemen
YT|Mayotte
ZA|South Africa|Republic of South Africa
ZM|Zambia|Republic of Zambia
ZW|Zimbabwe|Republic of Zimbabwe`;
const codes=new Map<string,string>();
for(const line of ISO_NAMES.split("\n")){
 const [code,...names]=line.split("|");
 for(const name of names){
  if(codes.has(name)&&codes.get(name)!==code)throw Error("Ambiguous ISO country mapping");
  codes.set(name,code);
 }
}
export function countryIso2(country:unknown):string|null{
 const value=validatedCountry(country);
 return value?codes.get(value)??null:null;
}
type IdentityRow={slug?:unknown;country?:unknown;country_code?:unknown;is_active?:unknown};
type IdentityMatch<T>={status:"found";row:T;canonicalSlug:string;canonicalCountry:string}|{status:"missing"|"ambiguous"};
type Reader<T>=(slug:string,country:string,countryCode?:string)=>Promise<T[]|null>;
const slugOk=(slug:string)=>slug.length<=140&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
export function destinationCanonicalPath(slug:string,country:string):string{
 return "/destinations/"+slug+(country?"?country="+encodeURIComponent(country):"");
}

/** Exact active source pair first. One bounded suffix fallback only on a
 * successful empty read. Ambiguity, malformed rows and source errors fail
 * closed. Both web and mobile use this same resolver and original country.
 */
export async function resolveDestinationIdentity<T extends IdentityRow>(slug:string,country:string,read:Reader<T>):Promise<IdentityMatch<T>>{
 if(!slugOk(slug)||country&&validatedCountry(country)!==country)return {status:"missing"};
 const exact=uniqueDestinationRow<T>(await read(slug,country),slug,country);
 if(exact.status==="ambiguous")return exact;
 if(exact.status==="found"){
  const row=exact.row;
  if(row.is_active!==true)return {status:"ambiguous"};
  const stored=validatedCountry(row.country);
  const code=countryIso2(stored);
  const suffix=code?"-"+code.toLowerCase():"";
  if(stored&&row.country===stored&&suffix&&slug.endsWith(suffix)){
   if(row.country_code!==code)return {status:"ambiguous"};
   const base=slug.slice(0,-suffix.length);
   if(slugOk(base)){
    // A direct suffix URL shares the legacy canonical only if its exact
    // country-qualified base is absent. A different existing row keeps its
    // own canonical; never merge two identities on a city name.
    const reverse=uniqueDestinationRow<T>(await read(base,stored),base,stored);
    if(reverse.status==="missing")return {status:"found",row,canonicalSlug:base,canonicalCountry:stored};
   }
   return {status:"found",row,canonicalSlug:slug,canonicalCountry:stored};
  }
  return {status:"found",row,canonicalSlug:slug,canonicalCountry:country};
 }
 const code=countryIso2(country);
 if(!code||slug.endsWith("-"+code.toLowerCase()))return {status:"missing"};
 const candidate=slug+"-"+code.toLowerCase();
 if(!slugOk(candidate))return {status:"missing"};
 const match=uniqueDestinationRow<T>(await read(candidate,country,code),candidate,country);
 if(match.status!=="found")return match;
 if(match.row.is_active!==true||match.row.country_code!==code)return {status:"ambiguous"};
 return {status:"found",row:match.row,canonicalSlug:slug,canonicalCountry:country};
}
