# Dataset catalogue

The app ships **42 map layers** in **11 categories**, all defined in [`src/features/maps/config/mapRegistry.ts`](../src/features/maps/config/mapRegistry.ts). That file is the single source of truth: `TOTAL_MAP_COUNT` and `TOTAL_CATEGORY_COUNT` are derived from it and feed the UI, SEO tags, `index.html` and the PWA manifest.

Open any layer directly with `?map=<id>`, for example [`?map=nobetci-eczaneler`](https://izmirharitalari.atacanymc.com.tr/?map=nobetci-eczaneler). Data comes from the [İzmir Metropolitan Municipality Open Data Portal](https://acikveri.bizizmir.com) under **CC BY 4.0**; each map shows its own source link and licence in the app.

> This table mirrors `mapRegistry.ts`. When you add or rename a layer, update both.

## Summary

| Category (UI label) | English | Layers |
| --- | --- | ---: |
| Sağlık | Health | 5 |
| Ulaşım | Transport | 6 |
| Dijital Hizmetler | Digital services | 1 |
| Afet | Emergency | 2 |
| Yaşam | City life | 2 |
| Belediye | Municipality | 1 |
| Eğitim | Education | 3 |
| Yönetim | Local government | 1 |
| Rekreasyon | Recreation | 6 |
| Kültür | Culture | 8 |
| Tarih | History | 7 |
| **Total** | | **42** |

## Layers

### Sağlık (Health)

| Layer | `map` id | Source |
| --- | --- | --- |
| [Nöbetçi Eczaneler](https://izmirharitalari.atacanymc.com.tr/?map=nobetci-eczaneler) | `nobetci-eczaneler` | [Portal dataset](https://acikveri.bizizmir.com/dataset/nobetci-eczaneler-ve-eczane-listesi) |
| [Tüm Eczaneler](https://izmirharitalari.atacanymc.com.tr/?map=eczaneler) | `eczaneler` | [Portal dataset](https://acikveri.bizizmir.com/dataset/eczaneler-listesi) |
| [Hastaneler](https://izmirharitalari.atacanymc.com.tr/?map=hastaneler) | `hastaneler` | [API endpoint](https://openapi.izmir.bel.tr/api/ibb/cbs/hastaneler) |
| [Aile Sağlığı Merkezleri](https://izmirharitalari.atacanymc.com.tr/?map=aile-sagligi-merkezleri) | `aile-sagligi-merkezleri` | [API endpoint](https://openapi.izmir.bel.tr/api/ibb/cbs/ailesagligimerkezleri) |
| [Veterinerlikler](https://izmirharitalari.atacanymc.com.tr/?map=veterinerlikler) | `veterinerlikler` | [API endpoint](https://openapi.izmir.bel.tr/api/ibb/cbs/veterinerlikler) |

### Ulaşım (Transport)

| Layer | `map` id | Source |
| --- | --- | --- |
| [Otoparklar](https://izmirharitalari.atacanymc.com.tr/?map=otoparklar) | `otoparklar` | [Portal dataset](https://acikveri.bizizmir.com/dataset/otopark-doluluk-ve-lokasyon-bilgileri) |
| [Taksi Duraklari](https://izmirharitalari.atacanymc.com.tr/?map=taksi-duraklar) | `taksi-duraklar` | [API endpoint](https://openapi.izmir.bel.tr/api/ibb/cbs/taksi-duraklar) |
| [Tren Garları](https://izmirharitalari.atacanymc.com.tr/?map=tren-garlari) | `tren-garlari` | [API endpoint](https://openapi.izmir.bel.tr/api/ibb/cbs/tren-garlari) |
| [Vapur İskeleleri](https://izmirharitalari.atacanymc.com.tr/?map=vapur-iskeleleri) | `vapur-iskeleleri` | [API endpoint](https://openapi.izmir.bel.tr/api/ibb/cbs/vapur-iskeleleri) |
| [BİSİM Bisiklet İstasyonları](https://izmirharitalari.atacanymc.com.tr/?map=bisim-istasyonlari) | `bisim-istasyonlari` | [Portal dataset](https://acikveri.bizizmir.com/dataset/bisim-istasyonlari) |
| [Otobüs Terminalleri](https://izmirharitalari.atacanymc.com.tr/?map=otobus-terminalleri) | `otobus-terminalleri` | [Portal dataset](https://acikveri.bizizmir.com/dataset/otobus-terminalleri) |

### Dijital Hizmetler (Digital services)

| Layer | `map` id | Source |
| --- | --- | --- |
| [WiZmirNET Noktaları](https://izmirharitalari.atacanymc.com.tr/?map=wizmirnet) | `wizmirnet` | [Portal dataset](https://acikveri.bizizmir.com/dataset/kablosuz-internet-baglanti-noktalari) |

### Afet (Emergency)

| Layer | `map` id | Source |
| --- | --- | --- |
| [Afet Toplanma Alanları](https://izmirharitalari.atacanymc.com.tr/?map=afet-toplanma-alanlari) | `afet-toplanma-alanlari` | [Portal dataset](https://acikveri.bizizmir.com/dataset/afet-ve-acil-durum-toplanma-alanlari) |
| [İtfaiye Grupları](https://izmirharitalari.atacanymc.com.tr/?map=itfaiye-gruplari) | `itfaiye-gruplari` | [Portal dataset](https://acikveri.bizizmir.com/dataset/itfaiye-gruplari) |

### Yaşam (City life)

| Layer | `map` id | Source |
| --- | --- | --- |
| [Semt Pazarları](https://izmirharitalari.atacanymc.com.tr/?map=semt-pazarlari) | `semt-pazarlari` | [Portal dataset](https://acikveri.bizizmir.com/dataset/semt-pazar-yerleri) |
| [İzmir Meydanları](https://izmirharitalari.atacanymc.com.tr/?map=meydanlar) | `meydanlar` | [Portal dataset](https://acikveri.bizizmir.com/dataset/meydanlar) |

### Belediye (Municipality)

| Layer | `map` id | Source |
| --- | --- | --- |
| [İzBB Hizmet Noktaları](https://izmirharitalari.atacanymc.com.tr/?map=izbb-hizmet-noktalari) | `izbb-hizmet-noktalari` | [Portal dataset](https://acikveri.bizizmir.com/dataset/izbb-hizmet-noktalari) |

### Eğitim (Education)

| Layer | `map` id | Source |
| --- | --- | --- |
| [Üniversiteler](https://izmirharitalari.atacanymc.com.tr/?map=universiteler) | `universiteler` | [API endpoint](https://openapi.izmir.bel.tr/api/ibb/cbs/universiteler) |
| [Liseler](https://izmirharitalari.atacanymc.com.tr/?map=liseler) | `liseler` | [API endpoint](https://openapi.izmir.bel.tr/api/ibb/cbs/liseler) |
| [Anaokulları](https://izmirharitalari.atacanymc.com.tr/?map=anaokullari) | `anaokullari` | [API endpoint](https://openapi.izmir.bel.tr/api/ibb/cbs/anaokullari) |

### Yönetim (Local government)

| Layer | `map` id | Source |
| --- | --- | --- |
| [Muhtarlıklar](https://izmirharitalari.atacanymc.com.tr/?map=muhtarliklar) | `muhtarliklar` | [API endpoint](https://openapi.izmir.bel.tr/api/ibb/cbs/muhtarliklar) |

### Rekreasyon (Recreation)

| Layer | `map` id | Source |
| --- | --- | --- |
| [Plajlar](https://izmirharitalari.atacanymc.com.tr/?map=plajlar) | `plajlar` | [API endpoint](https://openapi.izmir.bel.tr/api/ibb/cbs/plajlar) |
| [Hamamlar](https://izmirharitalari.atacanymc.com.tr/?map=hamamlar) | `hamamlar` | [API endpoint](https://openapi.izmir.bel.tr/api/ibb/cbs/hamamlar) |
| [Kaplıcalar](https://izmirharitalari.atacanymc.com.tr/?map=kaplicalar) | `kaplicalar` | [API endpoint](https://openapi.izmir.bel.tr/api/ibb/cbs/kaplicalar) |
| [Fuar Alanları](https://izmirharitalari.atacanymc.com.tr/?map=fuar-alanlari) | `fuar-alanlari` | [API endpoint](https://openapi.izmir.bel.tr/api/ibb/cbs/fuar-alanlari) |
| [Spor Salonları](https://izmirharitalari.atacanymc.com.tr/?map=spor-salonlari) | `spor-salonlari` | [Portal dataset](https://acikveri.bizizmir.com/dataset/spor-salonlari) |
| [Stadyumlar](https://izmirharitalari.atacanymc.com.tr/?map=stadyumlar) | `stadyumlar` | [Portal dataset](https://acikveri.bizizmir.com/dataset/stadyumlar) |

### Kültür (Culture)

| Layer | `map` id | Source |
| --- | --- | --- |
| [Kütüphaneler](https://izmirharitalari.atacanymc.com.tr/?map=kutuphaneler) | `kutuphaneler` | [API endpoint](https://openapi.izmir.bel.tr/api/ibb/cbs/kutuphaneler) |
| [Kültür Merkezleri](https://izmirharitalari.atacanymc.com.tr/?map=kultur-merkezleri) | `kultur-merkezleri` | [API endpoint](https://openapi.izmir.bel.tr/api/ibb/cbs/kultur-merkezleri) |
| [Opera ve Bale](https://izmirharitalari.atacanymc.com.tr/?map=opera-bale) | `opera-bale` | [API endpoint](https://openapi.izmir.bel.tr/api/ibb/cbs/opera-bale) |
| [Galeriler ve Salonlar](https://izmirharitalari.atacanymc.com.tr/?map=galeriler-salonlar) | `galeriler-salonlar` | [API endpoint](https://openapi.izmir.bel.tr/api/ibb/cbs/galeriler-salonlar) |
| [Senfoni Orkestrası](https://izmirharitalari.atacanymc.com.tr/?map=senfoni-orkestrasi) | `senfoni-orkestrasi` | [API endpoint](https://openapi.izmir.bel.tr/api/ibb/cbs/senfoni-orkestrasi) |
| [Sinemalar](https://izmirharitalari.atacanymc.com.tr/?map=sinemalar) | `sinemalar` | [API endpoint](https://openapi.izmir.bel.tr/api/ibb/cbs/sinemalar) |
| [Tiyatrolar](https://izmirharitalari.atacanymc.com.tr/?map=tiyatrolar) | `tiyatrolar` | [API endpoint](https://openapi.izmir.bel.tr/api/ibb/cbs/tiyatrolar) |
| [Müzeler](https://izmirharitalari.atacanymc.com.tr/?map=muzeler) | `muzeler` | [API endpoint](https://openapi.izmir.bel.tr/api/ibb/cbs/muzeler) |

### Tarih (History)

| Layer | `map` id | Source |
| --- | --- | --- |
| [Antik Kentler](https://izmirharitalari.atacanymc.com.tr/?map=antik-kentler) | `antik-kentler` | [API endpoint](https://openapi.izmir.bel.tr/api/ibb/cbs/antik-kentler) |
| [Antik Yapılar](https://izmirharitalari.atacanymc.com.tr/?map=antik-yapılar) | `antik-yapılar` | [API endpoint](https://openapi.izmir.bel.tr/api/ibb/cbs/antik-yapılar) |
| [Köşk ve Konaklar](https://izmirharitalari.atacanymc.com.tr/?map=kosk-konaklar) | `kosk-konaklar` | [API endpoint](https://openapi.izmir.bel.tr/api/ibb/cbs/kosk-konaklar) |
| [Kule, Anıt ve Heykeller](https://izmirharitalari.atacanymc.com.tr/?map=kule-anıt-heykeller) | `kule-anıt-heykeller` | [API endpoint](https://openapi.izmir.bel.tr/api/ibb/cbs/kule-anıt-heykeller) |
| [Tarihi Çarşı ve Hanlar](https://izmirharitalari.atacanymc.com.tr/?map=tarihi-carsi-hanlar) | `tarihi-carsi-hanlar` | [API endpoint](https://openapi.izmir.bel.tr/api/ibb/cbs/tarihi-carsi-hanlar) |
| [Tarihi Su Yapıları](https://izmirharitalari.atacanymc.com.tr/?map=tarihi-su-yapilari) | `tarihi-su-yapilari` | [API endpoint](https://openapi.izmir.bel.tr/api/ibb/cbs/tarihi-su-yapilari) |
| [Tarihi Yapılar](https://izmirharitalari.atacanymc.com.tr/?map=tarihi-yapılar) | `tarihi-yapılar` | [API endpoint](https://openapi.izmir.bel.tr/api/ibb/cbs/tarihi-yapılar) |

## Adding a dataset

See [Adding a new map layer](../CONTRIBUTING.md#adding-a-new-map-layer) in the contributing guide.
