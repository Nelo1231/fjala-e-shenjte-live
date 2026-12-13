import re
r"""Reels: Shorts-et dhe videot e fundit të kanaleve zyrtare YouTube të Kishës (KOASh, mitropolitë, Radio Ngjallja, korët).

Çdo orë: RSS-të publike të YouTube-it (pa çelës, falas) për Shorts-et (UUSH…) dhe videot e gjata (UULF…) të çdo kanali:
sjellin 15 të fundit me datën e publikimit. Çdo 6 orë (ku ka yt_dlp, p.sh. në PC): lista e plotë flat e skedave /shorts dhe /videos.
Çdo video mban «date» (nga RSS-ja ose nga hera e parë që u pa); data e ruajtur nuk humbet. Pa rrjet / pa yt_dlp: mbetet arkivi.
Titujt mbahen ashtu siç janë në YouTube. Dalja: data/reels.json (+ .js); `--force` e anashkalon kontrollin.
Kanalet u verifikuan si zyrtare (emri, përshkrimi, lidhjet nga faqet e tyre) më 3.12.2026."""
import datetime, json, os, sys, time
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "reels.json")
OUT_JS = os.path.join(ROOT, "data", "reels.js")
# (id, emri në aplikacion, kanali[, vetëm këto skeda])
CHANNELS = [
    ("radio", "Radio Ngjallja", "UC-n9jGnbmgnKNGBUsjo_LGA"),
    ("koash", "Kisha Orthodhokse Autoqefale e Shqipërisë", "UCbkqRu9kElIV3gxhycCHKxQ"),
    ("korce", "Mitropolia e Shenjtë e Korçës", "UCp-rZOalJROi3Z51F0ZX0DA", ("videos",)),
    ("korce2", "Mitropolia e Shenjtë e Korçës", "UC7FiyyIDz3IffJJSxBIGYmw", ("videos",)),
    ("elbasan", "Mitropolia e Elbasanit", "UC9qdbIBQwPGDNXdZfS0rxQg", ("videos",)),
    ("muzika", "Shkolla e Muzikës Bizantine", "UCEVPn4AZKMLP4jzSNBB5VAA"),
    ("kori", "Kori bizantin «Shën Joan Kukuzeli»", "UC57U8o2eBLgiDdWq40vKcsQ"),
    ("amerike", "Kryepiskopata Orthodhokse Shqiptare në Amerikë", "UCAdDH0GDx59ZroG5T90OcEg"),
    # kërkuar nga autori më 3.12.2026: vetëm reels (shorts), jo videot e gjata
    ("roots", "Roots of Orthodoxy", "UCzjjkfbUk3zoWN5D_EEjgDA", ("shorts",)),
    ("saints", "The Saint Stories", "UC9jsqBMKJF5yLp-RPTco5aw", ("shorts",)),   # kërkuar nga autori më 3.12.2026; kanali ka vetëm shorts
    # kërkuar nga autori (TikTok @beliefclips) më 3.12.2026: TikTok-u nuk lexohet pa hyrje, të njëjtat video janë te kanali YouTube
    ("belief", "Beliefclips", "UCa4hLREunii5yX3ZVFjtj5w", ("shorts",)),   # përjashtim i miratuar nga autori (5.12.2026)
    # të shtuara 3.12.2026: kanale ortodokse lindore me Shorts (EN/EL/RO/SR/RU/AR), verifikuar me yt_dlp
    ('af', 'Ancient Faith', 'UCOA_vxLRZ3-PWpFBdHR-AyA', ("shorts", "videos")),
    ('holyres', 'Holy Resurrection', 'UCLYut6IxIvx5PxwUWMXJz8g', ("shorts", "videos")),
    ('elders', 'Orthodox Teaching of the Elders', 'UCemG7pFlyetQDzSgJogfekw', ("shorts", "videos")),
    ('nectar', 'Patristic Nectar', 'UCz72pwrQRTXibU14NmHep8w', ("shorts", "videos")),
    ('ethos', 'Orthodox Ethos', 'UChozbOPP6uOJ2UkiTZy-sgQ', ("shorts", "videos")),
    ('trisagion', 'Trisagion Films', 'UCuJkOr3hIxWuMeyl4G4SQ1g', ("shorts", "videos")),
    ('veil', 'Protecting Veil', 'UCKEgv7ANtYspL8zS_bm5OFQ', ("shorts", "videos")),
    ('optiko', 'Optiko English', 'UC-2osv2Z7rkW-v2MZs5R9gg', ("shorts", "videos")),
    ('tryphon', 'Fr Tryphon', 'UCizfiZg2JOhLgsNT5nG4k_w', ("shorts", "videos")),
    # ('photios', 'Saint Photios Orthodox Theological Seminary', 'UCgEVlUNCkLecfOwOTDYE6jg', ("shorts", "videos")),   # çaktivizuar 5.12.2026: jo ortodoks (jurisdiksion jokanonik (GOC))
    ('tzanetos', 'Tzanetos Kavaliotis', 'UC93LF1-T09tOWEz_BUdlNxg', ("shorts",)),
    # ('proobraz', 'Прообраз', 'UCEm8yEJ9rpXL-lo5i4ukMnA', ("shorts",)),   # çaktivizuar 4.12.2026: vetëm greqisht, shqip, anglisht
    ('dositheos', 'Γέροντας Δοσίθεος', 'UCmQOd3XZK8Vu9f7ZEzfmX9A', ("shorts", "videos")),
    ('orthoporeia', 'ΟΡΘΟΠΟΡΕΙΑ', 'UC_kXyFIdlQ9HXsziGqa3wnw', ("shorts", "videos")),
    ('limassol', 'Ιερά Μητρόπολη Λεμεσού', 'UC7SdiK5YFKehbTplFXiwVeA', ("shorts",)),
    ('gnosi', 'Ορθόδοξη Γνώση', 'UC_2OyQte78Upf43host2Ajw', ("shorts", "videos")),
    ('opista', 'Orthodox Christian Faith / Ορθόδοξη Πίστη', 'UCcEey6hj8Kbk1v5XyPdk2Kg', ("shorts", "videos")),
    # ('putna', 'Mănăstirea Putna', 'UCFwQ9MMZSMYJ8pevvLHS79g', ("shorts",)),   # çaktivizuar 4.12.2026: vetëm greqisht, shqip, anglisht
    # ('trinitas', 'Trinitas TV', 'UCcqFHIDYfKsaJ5KXZjzW7ZQ', ("shorts",)),   # çaktivizuar 4.12.2026: vetëm greqisht, shqip, anglisht
    # ('doxologia', 'Doxologia', 'UC48EI8pmHeFuZIn1O4qKu8A', ("shorts",)),   # çaktivizuar 4.12.2026: vetëm greqisht, shqip, anglisht
    # ('vasilije', 'Архимандрит Василије Костић', 'UCdVAgRT8VVPCLWjB802yOsg', ("shorts",)),   # çaktivizuar 4.12.2026: vetëm greqisht, shqip, anglisht
    # ('svetosav', 'Светосавска башта', 'UCl4EPH48ws5J356eg6RgVGw', ("shorts",)),   # çaktivizuar 4.12.2026: vetëm greqisht, shqip, anglisht
    # ('palamas', 'Saint Gregory Palamas (العربية)', 'UClXhkkNsLHeR-K62pq9VyeQ', ("shorts",)),   # çaktivizuar 4.12.2026: vetëm greqisht, shqip, anglisht
    # ('paisios_ar', 'Α.Α.Παΐσιος (العربية)', 'UCj-bwkImJAa7ZZRBfZe4MXQ', ("shorts",)),   # çaktivizuar 4.12.2026: vetëm greqisht, shqip, anglisht
    # të shtuara 4.12.2026: edhe kanale shqiptare dhe ortodokse lindore (EN/EL/RU/SR/BG/KA), verifikuar me yt_dlp
    ('alb_orth', 'Albanian Orthodoxia', 'UCY7jK-I0qQMivzgz3cVCXLw', ("shorts", "videos")),
    ('alb_caca', 'Anastasi Caca', 'UCpwFmpDoH588gkaAuQNrcHQ', ("shorts", "videos")),
    ('alb_korce', 'Katekizmi Orthodhoks, Korçë', 'UCtWbfjHu5KAoejV8p1zFl4w', ("shorts", "videos")),
    ('alb_dimroci', 'Aleksandër Dimroçi', 'UCIkResiAixcXtYy0MaqalNA', ("shorts", "videos")),
    # ('otrad', 'Orthodox Tradition', 'UCpYlPAi6ozjXYrTAZF0_0Aw', ("shorts", "videos")),   # çaktivizuar 5.12.2026: jo ortodoks (jurisdiksion jokanonik (GOC))
    ('elisabeth', 'St Elisabeth Convent', 'UC5PuZogASDicF0C0cmavfpw', ("shorts", "videos")),
    ('shandra', 'Orthodox Talks with Fr. Ivan Shandra', 'UC5p6ED4fEWylKAPGXbwavfA', ("shorts", "videos")),
    ('chantsww', 'Orthodox Chants Worldwide', 'UCGMA3umsBUSY-_1p8mMKNtg', ("shorts",)),
    ('saintday', 'A Saint Each Day', 'UCISKLJWoTxxJpXlVHt31vFw', ("shorts", "videos")),
    ('monopatia', 'Μονοπάτια Πίστης', 'UCkXYlO3-F1XdA2C6Ss6rwWw', ("shorts", "videos")),
    ('philoi_ephraim', 'Φίλοι Γέροντα Εφραίμ Αριζόνας', 'UCQ_UVbcG8r_PRm8JNPckQ1w', ("shorts", "videos")),
    # ('tkachev', 'Протоиерей Андрей Ткачёв', 'UCiXFDtLgmHpSbZ8rjk_TJtQ', ("shorts",)),   # çaktivizuar 4.12.2026: deklarata politike publike
    # ('iisus', 'Портал «Иисус»', 'UC7IZ2ypn4zEimCxYAluq_2A', ("shorts",)),   # çaktivizuar 4.12.2026: vetëm greqisht, shqip, anglisht
    # ('tvsoyuz', 'Телеканал Союз', 'UCmT_7bJwaBtmKqhBpwV6hmA', ("shorts",)),   # çaktivizuar 4.12.2026: vetëm greqisht, shqip, anglisht
    # ('exeget', 'Экзегет.ру', 'UCymsjx24eU3kRFUjeBsh47A', ("shorts",)),   # çaktivizuar 4.12.2026: vetëm greqisht, shqip, anglisht
    # ('delaljubavi', 'Дела љубави', 'UCJScgzEwJO7u8AuagBoDAUQ', ("shorts",)),   # çaktivizuar 4.12.2026: vetëm greqisht, shqip, anglisht
    # ('ognjen', 'Огњен Станковић', 'UCfjDO7fb_37Pael2C8DLpQg', ("shorts",)),   # çaktivizuar 4.12.2026: vetëm greqisht, shqip, anglisht
    # ('sofia', 'Телевизия на Софийската света митрополия', 'UCcX583G9bJsmhniNRFs3LMw', ("shorts",)),   # çaktivizuar 4.12.2026: vetëm greqisht, shqip, anglisht
    # ('kekelia', 'მამა შალვა კეკელია', 'UCwIjvFKdwgMzgj7cwXqYuXA', ("shorts",)),   # çaktivizuar 4.12.2026: vetëm greqisht, shqip, anglisht

    # të shtuara 4.12.2026 (greqisht/anglisht/shqip, verifikuar me yt_dlp): shorts + video të gjata
    # ('svs', "St Vladimir's Orthodox Theological Seminary", 'UCENBQET7diaC8QcAG9tH7Tw', ("shorts", "videos")),   # çaktivizuar 4.12.2026: përmbajtje administrative/polemike, jo shpirtërore
    # ('goarch', 'Greek Orthodox Archdiocese of America', 'UCTVCPFDKwtfTtPzIna-Lucg', ("shorts", "videos")),   # çaktivizuar 4.12.2026: përmbajtje administrative/polemike, jo shpirtërore
    ('goacanada', 'Greek Orthodox Archdiocese of Canada', 'UCYQbbbKA9vYnXnJJLzN1s_w', ("shorts", "videos")),
    # ('annunc', 'Annunciation Greek Orthodox Church, Rochester NY', 'UCIm_uULBBuB2ft6YlFXNExg', ("shorts", "videos")),   # çaktivizuar 4.12.2026: përmbajtje administrative/polemike, jo shpirtërore
    ('chaos', 'Christ in Chaos', 'UCbeMR-BrwOEmtkqscJZDbhA', ("shorts", "videos")),
    ('frmoses', 'Father Moses', 'UCAu1DpqF65ZXfsi5ZzzEFMw', ("shorts",)),   # pa videot e gjata (kishte edhe «reagime» ndaj lojërave)
    ('damick', 'Fr. Andrew Stephen Damick', 'UC_gdcM1F_oJUdvXnsIp37XA', ("shorts", "videos")),
    ('journey', 'The Orthodox Journey', 'UC2vRAiEkAqtx2TlB07mfi2Q', ("shorts",)),
    ('pilgrim', 'The Orthodox Pilgrim', 'UCGbbjGemaOqkibfrHMI2QxA', ("shorts", "videos")),
    ('stmaryegypt', 'St. Mary of Egypt Orthodox Church, Kansas City', 'UCRsRbG4TurL1SxZIqugmQaw', ("shorts", "videos")),
    ('ancient', 'The Ancient Church', 'UCScpHHoh8S3tVOujFzsDINw', ("shorts",)),
    # ('evangel', 'Evangelising Eastern Orthodoxy', 'UCXncj2zJGADfgI10cJ0c9GQ', ("shorts",)),   # çaktivizuar 5.12.2026: jo ortodoks (protestant, synon të kthejë ortodoksët)
    ('jtravel', 'A Journey of Faith - Το ταξίδι της πίστης', 'UCCS0SguvFsAv6UtxCx_tenw', ("shorts", "videos")),
    ('arizonitis', 'Arizonitis', 'UC5UtBTjdLVmz7hkx1ChX82w', ("shorts", "videos")),
    ('trikki', 'Ιερά Μητρόπολη Τρίκκης, Γαρδικίου και Πύλης', 'UCqBuuydegucYiDv0BbkS_Wg', ("shorts", "videos")),
    ('ormin', 'Ορθόδοξα Μηνύματα', 'UCqFgpsiMj7LSz9Ctk46uHHQ', ("shorts", "videos")),
    ('witnessuk', 'The Orthodox Witness UK (Φανάρι)', 'UClmmyNz2a_8HSk8fgdKww_A', ("shorts", "videos")),
    ('pantokrator', 'Holy Monastery of Pantokrator, Mount Athos', 'UCZwhnqWHmZBdamgPZu0Lk5Q', ("shorts", "videos")),
    ('alb_optiko', 'Optiko Al', 'UCJzLzlzkv5V7r4In9-nQAqw', ("shorts",)),
    # filma të krishterë biblikë (kanale zyrtare, vetëm shorts): çelësat film_ etiketohen si filma
    ('film_chosen', 'The Chosen', 'UCBXOFnNTULFaAnj24PAeblg', ("shorts",)),   # përjashtim i miratuar nga autori (5.12.2026)
    # ('film_lumo', 'Lumo Project Films', 'UCjiDMt6Lm1jYQvSp4BROWVw', ("shorts",)),   # çaktivizuar 5.12.2026: jo ortodoks (jodenominacional (jo ortodoks))
    # të shtuara 5.12.2026: vetëm ortodoksë lindorë (greqisht/anglisht/shqip), verifikuar me yt_dlp (tituj + përshkrim)
    ('alb_kisha', 'Kisha Orthodhokse në Shqipëri', 'UCPNKFdDfS-h3IfybUXPc5-g', ("videos",)),
    ('alb_oaca', 'Kisha Orthodhokse Autoqefale e Shqipërisë (arkiv)', 'UCbOzfp3koI8qjJn8PJGdmgQ', ("videos",)),
    ('morphou', 'Ομιλίες Μητροπολίτου Μόρφου', 'UCyZRBAjtgIVJIe9wq8eYWOA', ("videos",)),
    ('athostrav', 'Orthodox Traveler | Mount Athos', 'UCv5JCJQDH_zRnRV6UfggEmA', ("shorts", "videos")),
    ('agioritis', 'Agioritis', 'UCCdcA6hHHKxMBv7J-gAOIfw', ("shorts", "videos")),
    ('anabasis', 'Ανάβασις Ψυχής', 'UCx-RKAppY-jS8fcVuk4uWpg', ("shorts", "videos")),
    ('thermi', 'Ορθόδοξες Ομιλίες - Άγιος Νικόλαος Θέρμης', 'UCltx80QYqBkgpHO7aRGxG6A', ("videos",)),
    ('hxomiliai', 'Χριστιανικές Ορθόδοξες ομιλίες', 'UCgaquJwkjZ-5DTdqaKm7GAw', ("shorts", "videos")),
    ('orthtalks', 'Orthodox Talks (Archangel Michael Monastery, Sydney)', 'UCXylAJpasmGnyoeeZSWi6dg', ("videos",)),
    ('stmaryant', 'St Mary Orthodox Church (Antiochian)', 'UCsTxqb1Y5wwd7g2hEjeSEhw', ("videos",)),
    ('ocpodcast', 'Orthodox Christian Podcast', 'UC1JX7jjtDWeEFmDL6HvKdsQ', ("videos",)),
    # të shtuara 7.12.2026: kanale zyrtare kanonike (verifikuar me yt_dlp: emri, përshkrimi, videot e fundit)
    ('alb_edukim', 'Edukim i Krishterë Orthodhoks', 'UC0BBawhZudBCmBk78VZW_3A', ("shorts", "videos")),
    ('ecpatr', 'Ecumenical Patriarchate - Οικουμενικό Πατριαρχείο', 'UCKI8qrhCCFO5SZYFVh_dNYg', ("videos",)),
    ('antiochian', 'Antiochian Orthodox Christian Archdiocese of North America', 'UC6bJB0JU-whbPsUnP77cMtQ', ("shorts", "videos")),
    ('myrtidiotissa', 'Ι. Ν. Παναγίας Μυρτιδιωτίσσης Πειραιώς', 'UCi2-K7UZx4Z_1NMY6F4KQvw', ("shorts", "videos")),
    # të shtuara 13.12.2026: kanale kanonike të verifikuara (faqja e kanalit, përshkrimi, titujt e fundit, RSS aktiv deri 12.2026)
    ('alb_katekizmi', 'Zyra e Katekizmit e Kryepiskopatës së Tiranës (KOASh)', 'UCkP3gyWmLYJIxgq6JNNCKNQ', ("shorts", "videos")),   # shqip; zyra e katekizmit e KOASh-it, videot e fundit 12.2026
    ('alb_philly', 'Kisha Orthodhokse Shqiptare «Shën Gjon Gojarti», Filadelfia', 'UCvxaep5tVQMyoVdXYFRfOfA', ("videos",)),   # shqip/anglisht; kisha shqiptare orthodhokse në Filadelfia; Liturgji me ipeshkvin Nikodhim dhe Mitr. Tikhon (OCA)
    ('thessal', 'Ιερά Μητρόπολις Θεσσαλονίκης', 'UC4HTR6OInP27A6Q0KCu5SWQ', ("videos",)),   # kanali zyrtar i Mitropolisë (Kisha e Greqisë)
    ('pyrgetos', 'Ιερά Μονή Αγίου Νικοδήμου Πυργετού', 'UC-ATg6fmjtW3ezZ0Y5CRm7Q', ("videos",)),   # manastir; vitet e shenjtorëve dhe katekizëm
    ('filyrou', 'Ιερά Μονή Αγίου Ραφαήλ Φιλύρου', 'UCJf_fj3JMxe8YDVGWKx_mMA', ("shorts", "videos")),   # manastir; reels dhe homili
    ('akrata', 'Ιερά Μονή Αγίας Τριάδος Ακράτας', 'UCpirUtgQVvMPEYn0RmoE1vg', ("shorts", "videos")),   # manastir (Akaia); spiritualitet orthodhokse, përshkrimi i kanalit
    ('agdimitrios', 'Ιερός Ναός Αγίου Δημητρίου Δήμου Αγίου Δημητρίου', 'UC7Rg2xSvXMBott-AasT6DZQ', ("shorts", "videos")),   # famulli; kanali zyrtar i tempullit
    ('agianapa', 'Ιερός Ναός Παναγίας Αγίας Νάπας', 'UCC3MRUbJ2uxyUZr35YNFFdA', ("shorts",)),   # famulli (Qipro, Kisha e Qipros); kanali zyrtar i tempullit
    ('nafpaktos', 'Ἐκκλησιαστική Παρέμβαση Ἱερὰ Μητρόπολις Ναυπάκτου', 'UCb7saV0QarXc9K7-rz7UrMQ', ("videos",)),   # kanali i Mitropolisë së Nafpaktit (Mitr. Hierotheos)
    ('kosmosoteira', 'Παναγία Κοσμοσώτειρα TV', 'UCSa2nPreeFrPEDN28wjOHww', ("shorts", "videos")),   # famulli, misioni orthodhoks (Afrikë)
    ('andreas_lef', 'Ιερός Ναός Αποστόλου Ανδρέα, Αγλαντζιά (Λευκωσία)', 'UCmyqWSQwTs9hcnfxkkWb0tA', ("videos",)),   # famulli i Kishës së Qipros
    ('lampidona', 'Ιερά Μονή Παναγίας Λαμπηδόνας Πηλίου', 'UCxxUKKI9hrU0xejwWoLAXjw', ("shorts", "videos")),   # manastir (Pelion); fjalët e Plakut Krisostom
    ('vatopedi', 'Holy Great Monastery of Vatopedi', 'UCxaIcjHMO5awom0KYixL4DA', ("videos",)),   # manastiri i Malit Athos, Patriarkana Ekumenike
    ('mesogaia', 'Ι.Μ. Μεσογαίας & Λαυρεωτικής', 'UC8mAPAD7HRhmmJLwVipvO3g', ("videos",)),   # kanali zyrtar i Mitropolisë (Kisha e Greqisë)
    ('corfu', 'Ιερό Προσκύνημα Αγ. Σπυρίδωνα & Μητρόπολη Κέρκυρας', 'UC-ox8zScPlH6xz9XbW6qD7g', ("videos",)),   # pelegrinazh dhe Mitropoli (Kerkyra); kanali zyrtar
    ('neaionia', 'Ι.Μ. Νέας Ιωνίας και Φιλαδελφείας', 'UCG8JN4ISYnVQ51-RTTg1tAw', ("videos",)),   # kanali zyrtar i Mitropolisë (Kisha e Greqisë)
    ('dimitriados', 'Ιερά Μητρόπολις Δημητριάδος (IMDimitriados)', 'UClwpPhsl99VOcuVaS-lVKeQ', ("shorts", "videos")),   # kanali i Mitropolisë; «Dimitriados Ignatios në 60 sekonda»
    ('dionysiou', 'Ιερά Μονή Αγίου Διονυσίου εν Ολύμπω', 'UCQ4zuexhwIBeftXXbpPOryw', ("videos",)),   # manastir; ligjëratat e Arkim. Maksimit Kiritsis
    ('kykkos', 'Ι. Μ. Κύκκου (Kykkos Monastery)', 'UCb-R-Q9gHsx2NGHAuGmViGA', ("videos",)),   # manastiri Stavropegjial i Kikut, Kisha e Qipros
    ('psoinos', 'π. Δανιήλ Ψωίνος - Λόγος Θεού', 'UCDYs8QN_V7YCs2BegMMwjVQ', ("videos",)),   # arkimandrit; ligjërata mbi Shkrimin
    ('kanakis', 'Αρχιμ. Ιάκωβος Κανάκης', 'UCQ1qyjUge8k3AI57KLspDpA', ("shorts", "videos")),   # arkimandrit, famulli Metamorfosi i Shpëtimtarit, Moschato (Athinë)
    ('topalis', 'Αρχιμανδρίτης π. Σεβαστιανός Τοπάλης', 'UC_qk3aVzRc1QuDRBKvo5FZg', ("videos",)),   # arkimandrit; agrypni dhe ligjërata në Katedralen
    ('konstantia', 'Ιερά Μητρόπολις Κωνσταντίας και Αμμοχώστου', 'UCPK1fmyUVKgzIs-e-J2Cf2Q', ("videos",)),   # kanali i Mitropolisë (Kisha e Qipros)
    ('mull', 'Mull Monastery (Orthodox Monastery of All Celtic Saints)', 'UC7sn-Dvsl2_Q_KpjQkBN0Zg', ("videos",)),   # manastir orthodhoks, Skoci
    ('seraphim', 'Fr Seraphim', 'UC3puFf-lxwTWBFCfHHjCz2A', ("shorts", "videos")),   # themeluesi i manastireve Mull dhe Iona (Skoci), përshkrimi i kanalit
    # ('vassa', 'Coffee with Sr. Vassa', 'UCH-FBwgf93rU-g8BH3xiuUQ', ("videos",)),   # Motra Vassa Larin, murgeshë e ROCOR, liturgjiste   # çaktivizuar 13.12.2026: gjendja kishtare e paqartë
    ('stmarkgoa', 'Saint Mark Greek Orthodox Church', 'UC8epEPDB-8d_fgidg9naKTA', ("videos",)),   # famulli grek (Arkidioqeza e Amerikës)
    ('jordanville', 'Holy Trinity Monastery, Jordanville', 'UClA8NEV4h4gFyW5_uvOa3FA', ("videos",)),   # manastiri i ROCOR-it (në bashkësi me Patriarkanën e Moskës dhe të gjitha Kishat kanonike)
    ('tikhonsem', "St. Tikhon's Orthodox Theological Seminary", 'UCvISOLzklHSi7UWi2Vq1BTQ', ("videos",)),   # seminar i Kishës Orthodhokse në Amerikë (OCA)
    ('holycrossmon', 'Holy Cross Monastery (Wayne, WV)', 'UCQ-sqeQbmgzrL0t8uFJm4Ew', ("videos",)),   # manastir orthodhoks anglisht-folës, ROCOR
    ('hermanak', 'Saint Herman of Alaska Orthodox Church, Stafford VA', 'UCKmjs2eKrc7AqfEg-EK62JQ', ("shorts", "videos")),   # famulli i OCA-së
    ('frspyridon', 'Father Spyridon', 'UCkpBmkoZ6yToHhB8uFDp46Q', ("videos",)),   # prift i ROCOR-it (përshkrimi i kanalit); predikime
    ('truebenbach', 'Fr. Paul Truebenbach', 'UCwM85JyYBUpjYqU-W29yung', ("shorts", "videos")),   # prift orthodhoks (Utah), tempull i ri; mësime për relikiet
    ('allsaints_lv', 'All Saints Russian Orthodox Church, Las Vegas', 'UCbAYkkb17FzxrLX6dyVngHQ', ("shorts", "videos")),   # famulli i ROCOR-it (përshkrimi), pyetje-përgjigje me ipeshkvin
    ('edinburgh_icon', 'Edinburgh School of Icon Painting', 'UCZ3o3i57PxymwwJTnNxL9iA', ("shorts",)),   # shkollë e ikonografisë orthodhokse
    ('frmoses_serm', 'Father Moses Sermons', 'UCVpmQEweyFKyN73eFj4zHvw', ("videos",)),   # kanali i dytë i Fr. Moses: homili javore
    ('ocn', 'Orthodox Christian TV (Orthodox Christian Network)', 'UCRPIRLSKdpXGRuBh3r_Q3Qw', ("shorts",)),   # anglisht; Rrjeti Orthodhoks Kristian (OCN) me Pemptousia, shërbesa e Asamblesë së Ipeshkvijve Kanonikë; shorts 12.2026
    ('holyorth', 'Holy Orthodoxy', 'UC6povvKvmNy2K1jeMu5tOSg', ("shorts",)),   # anglisht; fjalët, mrekullitë dhe jetët e Etërve të Shenjtë (përshkrimi i kanalit), shorts 12.2026
]
HIDDEN = ("[Private video]", "[Deleted video]")
MAX_AGE = 55 * 60          # RSS-të: çdo orë (sinkronizimi punon çdo orë): reels e reja dalin shpejt
DEEP_AGE = 6 * 3600        # lista e plotë me yt_dlp: çdo 6 orë (është e ngadaltë)
N_SHORTS, N_VIDEOS = 100, 30
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"


def extract(url, n):
    import yt_dlp
    opts = {"extract_flat": True, "quiet": True, "no_warnings": True, "skip_download": True, "playlistend": n}
    for _ in range(3):
        try:
            with yt_dlp.YoutubeDL(opts) as ydl:
                return ydl.extract_info(url, download=False)
        except Exception:
            time.sleep(2)
    return None


# reklama / njoftime (jo përmbajtje shpirtërore): transmetime live, abonime, dyqane, oferta
PROMO = re.compile(r"new episode|next episode|skip this clip|season \d|watch (now|free|it)|in theaters|now streaming|streaming on|stream (it )?now|the chosen app|dallas|livestream|live stream|\bjoin (?:us|the)\b|subscribe|patreon|paypal|merch|giveaway|discount|free shipping|pre-?order|available now|link in bio|use code|sponsor", re.I)


def tab(cid, name, kind, n):
    info = extract(f"https://www.youtube.com/channel/{cid}/{kind}", n)
    out = []
    for e in (info or {}).get("entries") or []:
        if not e or not e.get("id") or len(e["id"]) != 11:
            continue
        t = (e.get("title") or "").strip()
        if not t or t in HIDDEN or PROMO.search(t):
            continue
        d = e.get("duration")
        if kind == "videos" and (not d or d > 7200):
            continue   # transmetime live / regjistrime shumëorëshe nuk hyjnë te Video
        out.append({"id": e["id"], "title": t, "dur": int(d) if d else 0, "ch": name})
    return out


def rss(cid, kind):
    """15 videot e fundit të skedës (UUSH = shorts, UULF = videot e gjata) me datën e publikimit; [] kur s'ka / dështon"""
    import urllib.request, xml.etree.ElementTree as ET
    pl = ("UUSH" if kind == "shorts" else "UULF") + cid[2:]
    A, Y = "{http://www.w3.org/2005/Atom}", "{http://www.youtube.com/xml/schemas/2015}"
    for _ in range(2):
        try:
            req = urllib.request.Request("https://www.youtube.com/feeds/videos.xml?playlist_id=" + pl, headers={"User-Agent": UA})
            root = ET.fromstring(urllib.request.urlopen(req, timeout=20).read())
            break
        except Exception as exc:
            if getattr(exc, "code", 0) == 404:
                return []
            time.sleep(1.5)
    else:
        return None
    out = []
    for e in root.findall(A + "entry"):
        vid, t, d = (e.findtext(Y + "videoId") or "").strip(), (e.findtext(A + "title") or "").strip(), (e.findtext(A + "published") or "").strip()
        if len(vid) == 11 and t and t not in HIDDEN and not PROMO.search(t):
            out.append({"id": vid, "title": t, "date": d})
    return out


def _iso(s):
    try:
        return datetime.datetime.fromisoformat(str(s).replace("Z", "+00:00"))
    except ValueError:
        return None


def main(force=False):
    force = force or "--force" in sys.argv
    try:
        with open(OUT, encoding="utf-8") as f:
            prev = json.load(f)
    except (OSError, ValueError):
        prev = {}
    now = datetime.datetime.now(datetime.timezone.utc)
    age = lambda k: (now - (_iso(prev.get(k) or "") or datetime.datetime(2000, 1, 1, tzinfo=datetime.timezone.utc))).total_seconds()
    try:
        import yt_dlp  # noqa: F401
        have_dl = True
    except ImportError:
        have_dl = False
    deep = have_dl and (force or age("deep") >= DEEP_AGE or not prev)
    if not force and not deep and age("updated") < MAX_AGE:
        return "Reels: të freskëta (më pak se 1 orë); u anashkalua"
    jobs = [(c, k, n) for c in CHANNELS for k, n in (("shorts", 150 if c[0].startswith("alb_") else N_SHORTS), ("videos", N_VIDEOS)) if len(c) < 4 or k in c[3]]
    # RSS-të (të lehta): 4 njëherësh, që YouTube-i të mos ngarkohet
    with ThreadPoolExecutor(4) as ex:
        feeds = list(ex.map(lambda j: rss(j[0][2], j[1]), jobs))
    flat = [None] * len(jobs)
    if deep:
        with ThreadPoolExecutor(6) as ex:
            flat = list(ex.map(lambda j: tab(j[0][2], j[0][1], j[1], j[2]), jobs))
    if not any(feeds) and not any(flat):
        return "Reels: asgjë nuk u lexua; u ruajt arkivi"
    stamp = now.isoformat(timespec="seconds")
    shorts, videos, seen, n_new, n_dated = {}, {}, set(), 0, 0
    for (c, k, n), fd, fl in zip(jobs, feeds, flat):
        old = ((prev.get(k) or {}).get(c[0])) or []
        dates = {v["id"]: v["date"] for v in old if v.get("date")}
        dates.update({v["id"]: v["date"] for v in fd or []})
        base = fl if fl else [dict(v) for v in old]
        known = {v["id"] for v in base}
        oldids = {v["id"] for v in old}
        # të rejat e RSS-së që lista s'i ka ende (p.sh. kur yt_dlp mungon): në krye, sipas datës
        fresh = sorted([{"id": v["id"], "title": v["title"], "dur": 0, "ch": c[1], "date": v["date"]} for v in fd or [] if v["id"] not in known],
                       key=lambda v: v["date"], reverse=True)
        lst = (shorts if k == "shorts" else videos).setdefault(c[0], [])
        for pos, v in enumerate(fresh + base):
            if v["id"] in seen:
                continue
            seen.add(v["id"])
            v["ch"] = c[1]
            d = dates.get(v["id"]) or v.get("date") or ""
            # pa RSS: hera e parë që u pa (vetëm te kreu i një kanali që e njihnim; kanalet e reja s'marrin datë të sajuar)
            if not d and old and v["id"] not in oldids and pos < 10:
                d = stamp
            if d:
                v["date"] = d
                n_dated += 1
            else:
                v.pop("date", None)
            if v["id"] not in oldids:
                n_new += 1
            lst.append(v)
        del lst[n + 20:]
    doc = {"updated": stamp, "deep": stamp if deep and any(flat) else prev.get("deep", ""),
           "channels": [{"id": c[0], "name": c[1], "channel": c[2]} for c in CHANNELS],
           "shorts": shorts, "videos": videos}
    body = json.dumps(doc, ensure_ascii=False, separators=(",", ":"))
    for path, text in ((OUT, body), (OUT_JS, "window.FS_DATA=window.FS_DATA||{};window.FS_DATA.reels=" + body + ";\n")):
        tmp = path + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            f.write(text)
        os.replace(tmp, path)
    ns, nv = sum(map(len, shorts.values())), sum(map(len, videos.values()))
    return (f"Reels: {ns} shorts · {nv} video · {n_new} të reja · {n_dated} me datë · RSS {sum(1 for x in feeds if x)}/{len(jobs)}"
            + (f" · yt_dlp {sum(1 for x in flat if x)}/{len(jobs)}" if deep else " · pa yt_dlp këtë herë"))


if __name__ == "__main__":
    print(main())
