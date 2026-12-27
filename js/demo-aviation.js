const profileKey = 'jetmaster:aircraft-profiles:v1';
export function restoreProfiles(fleet) {
  const saved = JSON.parse(localStorage.getItem(profileKey) || '{}');
  for (const plane of fleet) Object.assign(plane, {
    registrationPlace:'中国', ownerName:'云际托管', passengerSeatCount:'14',
    crewSeatCount:'3', productionYear:'2022'
  }, saved[plane.id]);
}
export function updateProfile(fleet, id, fields) {
  const plane = fleet.find(item => item.id === id);
  const saved = JSON.parse(localStorage.getItem(profileKey) || '{}');
  if (!plane || fields.version !== (saved[id]?.version ?? plane.version))
    throw Error('档案已变更，请刷新后重试');
  const next = {...plane, ...fields, id, version:plane.version+1};
  next.registration = next.registrationNo;
  if (next.passengerSeatCount != null) next.seatCapacity=Number(next.passengerSeatCount);
  if (fleet.some(item => item !== plane && item.registrationNo === next.registrationNo))
    throw Error('注册号已存在');
  saved[id] = next;
  localStorage.setItem(profileKey, JSON.stringify(saved));
  return Object.assign(plane,next);
}
export const resetProfiles = () => localStorage.removeItem(profileKey);

let directory;
async function loadDirectory() {
  const {default: rows} = await import('./demo-airports.js');
  const countries = new Map(), codes = new Map(), zones = new Map([['GMT+8','Asia/Shanghai']]);
  const airports = rows.map(([iataCode,icaoCode,nameZh,nameEn,shortNameZh,zone,cityName,cityNameEn,countryId,countryNameZh,countryNameEn,latitude,longitude,elevationFt,enabled,airportType])=>{
    if (countryId && !countries.has(countryId))
      countries.set(countryId,{iso2Code:countryId,nameZh:countryNameZh||countryId,nameEn:countryNameEn});
    if (!zones.has(zone)) {
      try { new Intl.DateTimeFormat('en',{timeZone:zone}); zones.set(zone,zone); }
      catch { zones.set(zone,''); }
    }
    const timeZoneId = zones.get(zone);
    codes.set(icaoCode,(codes.get(icaoCode)||0)+1);
    return {id:'airport_'+iataCode,version:1,iataCode,icaoCode,nameZh,nameEn,shortNameZh,timeZoneId,
      cityName:cityName||cityNameEn,cityNameZh:cityName,cityNameEn,countryId,countryCode:countryId,
      countryNameZh,countryNameEn,latitude,longitude,elevationFt,enabled,airportType};
  });
  const choices = airports.filter(a=>a.enabled && a.timeZoneId && /^[A-Z0-9]{4}$/.test(a.icaoCode)
    && a.icaoCode!=='XXXX' && codes.get(a.icaoCode)===1);
  return {airports,choices,countries:[...countries.values()]};
}
const has = (value,term) => !term || value.toUpperCase().includes(term.trim().toUpperCase());
export async function airportQuery(path,q,paginate) {
  const {airports,choices,countries} = await (directory ??= loadDirectory());
  if(path.endsWith('/countries')) return paginate(countries,q);
  if(path.endsWith('/suggestions')){
    const key=(q.q||'').trim().toUpperCase();
    const found=choices.filter(a=>has([a.icaoCode,a.iataCode,a.nameZh,a.nameEn,a.shortNameZh,a.cityName,a.cityNameEn].join(' '),key));
    const rank=a=>a.icaoCode===key?0:a.iataCode===key?1:a.icaoCode.startsWith(key)||a.iataCode.startsWith(key)?2:3;
    return found.sort((a,b)=>rank(a)-rank(b)).slice(0,q.limit||20);
  }
  return paginate(airports.filter(a=>has(a.icaoCode,q.icaoCode)&&has(a.iataCode,q.iataCode)
    && has([a.nameZh,a.nameEn,a.shortNameZh].join(' '),q.airportName)
    && has(a.cityName,q.cityName)&&has(a.cityNameEn,q.cityNameEn)
    && (!q.countryCode||a.countryId===q.countryCode)),q);
}
