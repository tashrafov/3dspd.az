/* =====================================================================
   3DSPD — site settings. This is the only file you need to edit.
   After editing, upload it to GitHub; the site updates in about a minute.
   ===================================================================== */
window.SITE = {
  brand: '3DSPD',

  // Phone shown on the site and used for "Call" (international format, spaces are fine).
  phone: '+994 10 201 42 42',

  // WhatsApp number: digits only, with country code, no + (e.g. 994102014242).
  whatsapp: '994102014242',

  // Message that opens pre-written when someone taps a WhatsApp button.
  whatsappText: {
    az: 'Salam! 3dspd.az saytından yazıram.',
    ru: 'Здравствуйте! Пишу с сайта 3dspd.az.',
    en: 'Hello! I am writing from 3dspd.az.',
    tr: 'Merhaba! 3dspd.az sitesinden yazıyorum.'
  },

  // Usernames only, without @ or links.
  instagram: '3dspd.az',
  tiktok: '3dspd.az',

  // Address shown under "Contact", in each language.
  address: {
    az: 'Ceyhun Hacıbəyli küçəsi 116B (758–759-cu məhəllə, ev 28C), Bakı AZ1007',
    ru: 'ул. Джейхуна Гаджибейли 116B (квартал 758–759, дом 28C), Баку AZ1007',
    en: '116B Jeyhun Hajibeyli St (block 758–759, building 28C), Baku AZ1007',
    tr: 'Ceyhun Hacıbeyli Caddesi 116B (758–759. mahalle, bina 28C), Bakü AZ1007'
  },

  // "Get directions" opens this Google Maps link (the shop's exact pin).
  mapLink: 'https://maps.app.goo.gl/6fqtqGUqiNYmMYhDA',

  // Where the map is centred: latitude,longitude. To change it, right-click the shop in
  // Google Maps and click the numbers to copy them.
  mapQuery: '40.3905911,49.84688',   // the 3DSPD.AZ pin from the Google Maps link above

  // The shop's name exactly as it appears on Google Maps. The map searches for it, so Google
  // shows its own pin with this name. Set it to '' to show a plain pin at the coordinates instead.
  mapPlace: '3DSPD.AZ',

  // Opening hours, one line per row, in each language.
  hours: {
    az: ['B.e. – Şənbə: 10:00 – 19:00', 'Bazar: 11:00 – 18:00'],
    ru: ['Пн – Сб: 10:00 – 19:00', 'Вс: 11:00 – 18:00'],
    en: ['Mon – Sat: 10:00 – 19:00', 'Sun: 11:00 – 18:00'],
    tr: ['Pzt – Cmt: 10:00 – 19:00', 'Paz: 11:00 – 18:00']
  },
  // The same hours for Google (days: Mo Tu We Th Fr Sa Su).
  openingHours: ['Mo-Sa 10:00-19:00', 'Su 11:00-18:00']
};

/* =====================================================================
   WORKS (gallery). Put photos and videos in the "media" folder, then list
   them here. The order here is the order on the site (first = top left).

   type:     'image' or 'video'
   src:      file in the media folder, e.g. 'media/mirror-cover.jpg'
   thumb:    (optional) small copy for the grid, e.g. 'media/thumb/mirror-cover.jpg'.
             Loads faster on phones; the full file opens when tapped.
   poster:   (videos only) a still image shown before playing
   category: 'car', 'scan', 'design' or 'print', or several: ['car', 'print'].
             It decides which filter buttons a file appears under. A filter
             button with no files is hidden automatically.
   title:    short caption in each language (you can fill only az; others fall back to it)

   Tips: photos around 1600 px wide as .jpg or .webp; videos as .mp4 (H.264),
   under ~20 MB each, 10–30 seconds. Square or vertical (4:5) framing fits best.
   ===================================================================== */
window.GALLERY = (() => {
const OC = { az: ' — orijinal və surəti', ru: ' — оригинал и копия', en: ' — original and copy', tr: ' — orijinali ve kopyası' };
const pair = (az, ru, en, tr) => ({ az: az + OC.az, ru: ru + OC.ru, en: en + OC.en, tr: tr + OC.tr });
const photo = (name, category, title) =>
  ({ type: 'image', src: `media/${name}.jpg`, thumb: `media/thumb/${name}.jpg`, category, title });
const CAR = ['car', 'print'];

return [
  // videos first
  { type: 'video', src: 'media/lithophane-lamp.mp4', poster: 'media/lithophane-lamp.jpg', thumb: 'media/thumb/lithophane-lamp.jpg', category: 'print',
    title: { az: 'Fotodan lampa (litofan)', ru: 'Лампа из фотографии (литофан)', en: 'Photo lamp (lithophane)', tr: 'Fotoğraftan lamba (litofan)' } },
  { type: 'video', src: 'media/vent-panel-model.mp4', poster: 'media/vent-panel-model.jpg', thumb: 'media/thumb/vent-panel-model.jpg', category: ['design', 'print'],
    title: { az: 'Ventilyasiya paneli — çapa hazır 3D model', ru: 'Вентиляционная панель — 3D-модель, готовая к печати', en: 'Vent panel — 3D model ready to print', tr: 'Havalandırma paneli — baskıya hazır 3D model' } },
  { type: 'video', src: 'media/3d-model-solidworks.mp4', poster: 'media/3d-model-solidworks.jpg', thumb: 'media/thumb/3d-model-solidworks.jpg', category: 'design',
    title: { az: 'Hissənin 3D modeli', ru: '3D-модель детали', en: '3D model of a part', tr: 'Parçanın 3D modeli' } },
  // photos
  photo('grille-honeycomb', CAR, pair('Bamper barmaqlığı', 'Решётка бампера', 'Bumper grille', 'Tampon ızgarası')),
  photo('mirror-cover-white', CAR, pair('Güzgü qapağı', 'Крышка зеркала', 'Mirror cover', 'Ayna kapağı')),
  photo('wheel-center-cap', CAR, pair('Disk qapağı', 'Колпачок диска', 'Wheel centre cap', 'Jant göbek kapağı')),
  photo('fog-light-bezel', CAR, pair('Duman fənərinin çərçivəsi', 'Рамка противотуманной фары', 'Fog light bezel', 'Sis farı çerçevesi')),
  photo('large-bracket', CAR, pair('Kronşteyn', 'Кронштейн', 'Bracket', 'Braket')),
  photo('mirror-cover-inside', CAR, { az: 'Güzgü qapağı, bərkidiciləri ilə', ru: 'Крышка зеркала с креплениями', en: 'Mirror cover with its clips', tr: 'Ayna kapağı, klipsleriyle' }),
  photo('part-and-3d-model', ['design', 'print'], { az: 'Çap olunmuş hissə və onun 3D modeli', ru: 'Напечатанная деталь и её 3D-модель', en: 'Printed part next to its 3D model', tr: 'Basılmış parça ve 3D modeli' }),
  photo('fog-light-housing', CAR, pair('Duman fənərinin yuvası', 'Корпус противотуманной фары', 'Fog light housing', 'Sis farı yuvası')),
  photo('bumper-bracket', CAR, pair('Bamper kronşteyni', 'Кронштейн бампера', 'Bumper bracket', 'Tampon braketi')),
  photo('mirror-cover-gloss', CAR, pair('Güzgü qapağı', 'Крышка зеркала', 'Mirror cover', 'Ayna kapağı')),
  photo('bumper-panel', CAR, pair('Bamper paneli', 'Панель бампера', 'Bumper panel', 'Tampon paneli')),
  photo('mirror-cover-grey', CAR, pair('Güzgü qapağı', 'Крышка зеркала', 'Mirror cover', 'Ayna kapağı')),
  photo('bumper-mount', CAR, pair('Bamper bərkidicisi', 'Крепление бампера', 'Bumper mount', 'Tampon bağlantısı')),
  photo('plastic-cover', CAR, pair('Plastik qapaq', 'Пластиковая крышка', 'Plastic cover', 'Plastik kapak')),
  photo('mirror-cover-and-base', CAR, { az: 'Güzgü qapağı və altlığı', ru: 'Крышка и основание зеркала', en: 'Mirror cover and base', tr: 'Ayna kapağı ve tabanı' }),
  photo('trim-panel', CAR, pair('Plastik örtük', 'Пластиковая накладка', 'Plastic trim panel', 'Plastik kaplama paneli')),
  photo('printed-parts-1', CAR, { az: 'Çap etdiyimiz avto hissələr', ru: 'Напечатанные нами автодетали', en: 'Car parts we printed', tr: 'Bastığımız araç parçaları' }),
  photo('printed-parts-2', CAR, { az: 'Çap etdiyimiz avto hissələr', ru: 'Напечатанные нами автодетали', en: 'Car parts we printed', tr: 'Bastığımız araç parçaları' }),
];
})();
