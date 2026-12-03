# ⚓ Amiral Battı

2–4 kişilik, aynı cihazda oynanan, çevrimdışı çalışan Türkçe PWA. Vanilla HTML/CSS/JS, sunucu yok; veriler tarayıcıda (LocalStorage).

## GitHub Pages'te yayınlama
```bash
git init && git add . && git commit -m "Amiral Battı v1.0.0"
git branch -M main
git remote add origin https://github.com/KULLANICI/amiral-batti.git
git push -u origin main
```
GitHub'da **Settings → Pages → Branch: main / (root)** seçin. Adres: `https://KULLANICI.github.io/amiral-batti/`. Tüm yollar göreceli olduğundan alt dizinde çalışır.

## Atış kuralı
Bir kareye atış, hayatta olan tüm rakiplerin haritasında aynı koordinata gider. İstatistiklerde atış/isabet her rakip haritası için ayrı sayılır (isabet % hiçbir zaman 100'ü geçmez).

## PWA kurulumu
Android/Chrome: menü → "Ana ekrana ekle". iOS/Safari: Paylaş → "Ana Ekrana Ekle". İlk açılıştan sonra çevrimdışı çalışır. Sürüm yükseltirken `sw.js` içindeki `C` önbellek adını ve `app.js` içindeki `VER` değerini değiştirin.

## Yedekleme
Ayarlar → "JSON Olarak Dışa Aktar". Başka cihazda "İçe Aktar (Birleştir)" veya "(Üzerine Yaz)"; dosya doğrulanır, uygulamadan önce onay istenir.

## Özelleştirme
Gemiler `app.js` başındaki `SHIPS` dizisindedir.

## Test durumu
Yalnızca `node --check app.js` ile sözdizimi denetimi yapıldı. Tarayıcıda uçtan uca test **henüz yapılmadı**; yayınlamadan önce şunları elle deneyin: 2/3/4 kişilik oyun, geçersiz yerleşim, aynı kareye tekrar atış, batma/eleme/kazanan, sayfa yenileme, dışa/içe aktarma, uçak modunda açılış.
