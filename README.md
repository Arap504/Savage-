## v2.0 — Modern Cephe (varsayılan mod)

**Gerçek dünya etkenleri (v2.1):**
- ✈️ Hava gücü ve teknoloji, savaş gücünü çarpan olarak etkiler. Görünen asker sayısı gerçek kalır.
- 🪖 Yedek askerler ve milisler, savaş sürdükçe yavaş yavaş orduya katılır.
- 🚀 Füze stoğu büyük olan ülkeler (İran, Rusya, ABD, Çin, Kuzey Kore…) daha sık füze atar.
- 🏳️ Ordusu tükenen ülke teslim olur; bütün toprakları ona son savaşan ülkeye geçer.
- 🪖 Yenilen ülkenin kalan askerleri ve yedekleri kazanan ülkenin ordusuna katılır.
- 🚩 Her ülke kendi bayrağıyla boyanır; bayrak ülke boyundadır ve toprak büyüyüp küçüldükçe onunla birlikte büyür, küçülür. Ayarlardan Ülke boyunda/Küçük simge/Kapalı seçilebilir.
- 🛡️ NATO 5. madde: bir NATO üyesine saldırılırsa diğer üyeler savaşa girer. Bu kural ayarlardan kapatılabilir.
- ⛰️ Gerçek dağ sıraları haritada görünür ve saldırıyı yavaşlatır. Dağda saldıran çok kayıp verir, savunan korunur. Bu sıralar arasında Kafkaslar, Zagros, Doğu Anadolu, Himalaya, Alpler ve And Dağları var.

- Gerçek dünya haritası küçük kare hücrelere bölünür; savaşta cephe hücre hücre ilerler, işgal edilen topraklar saldıranın rengine boyanır.
- Uydu görünümlü arazi (çöl, orman, kar, dağ gölgesi); harita stili seçilebilir: Uydu / Siyasi / Gece.
- Büyük kıvrımlı ülke adları, şehirler ve "… ele geçirildi" etiketleri.
- Askerler ülke bayraklarıyla cephede gösterilir; ordu büyüklüğü büyük sayılarla yazar (kırmızı: senin tarafın, mavi: düşman).
- KAYIPLAR panelleri, füzeler (turuncu iz), donanma gemileri, deniz yoluyla çıkarma, başkent düşünce moral kaybı, teslim olma ve ilhak.
- Modlar: Komutan, Kum Havuzu, Gözlemci. Önceki bölge tabanlı oyun "Klasik Mod" olarak `classic.html` içinde duruyor.

# Savage Front — Modern Savaş Stratejisi

Gerçek zamanlı, mobil uyumlu modern savaş strateji oyunu (HTML5 Canvas, bağımlılıksız).

## Özellikler
- 🌍 **Gerçek dünya haritası**: 173 gerçek ülke, gerçek sınırlar ve başkentler, her ülkenin kendi bayrağı (büyük ülkeler birden çok bölgeye ayrılır)
- 🏖️ **Kum Havuzu modu**: sınırsız para, savaş ilanı olmadan her ülkeye saldırı, bölgelere asker ekleme, ülke değiştirme
- 🚩 **Bayraklı ordular**: saldırılar tek bir simge olarak değil, bayrak taşıyan asker mangaları ve tanklar olarak yürür, hedefte iki taraf bayraklarıyla çatışır
- Her oyunda rastgele üretilen harita (küçük / orta / büyük), kıtalar, adalar ve deniz yolları
- 6–12 yapay zekâ ülkesi: ekonomi, asker alımı, cephe takviyesi, saldırı, hava saldırısı, füze, diplomasi
- Birlikler: Piyade, Tank, Uçak · Binalar: Fabrika, Sığınak · Petrol kaynakları · Başkentler
- Diplomasi: savaş, barış, ittifak, hediye, ateşkes; müttefikler savaşa birlikte girer
- Rastgele olaylar: ayaklanma, ekonomik patlama, salgın, gönüllüler, sınır olayı, petrol keşfi
- Komutan modu ve Gözlemci (simülasyon) modu · 3 zorluk · 5 hız (⏸ 1× 2× 4× 8×)
- 6 tema: Klasik, Gece Operasyonu, Çöl Fırtınası, Kutup Cephesi, Kamuflaj, Radar
- Otomatik kayıt / yükleme, ses efektleri, titreşim, dokunmatik kaydırma ve iki parmakla yakınlaştırma
- Performans: harita bir kez çizilir, yalnızca değişen bölgeler yenilenir; nesne havuzları; 160 bölge / 12 ülke / 8× hızda 60 FPS

## Oynamak
- Tarayıcı: `www/index.html` dosyasını açın.
- Android: GitHub Actions her push'ta APK derler → depo **Releases** sayfasındaki `apk-latest` sürümünden `SavageFront.apk` indirin.

## Veri kaynakları
- Ülke sınırları: Natural Earth 1:110m (kamu malı), `world-atlas` paketi
- Ülke adları/başkentler: `world-countries` (ODbL)
- Bayraklar: `flag-icons` (MIT)
- Yeniden üretmek için: `tools/build-world.js`
