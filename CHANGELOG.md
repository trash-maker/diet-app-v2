# Changelog

Tutte le modifiche rilevanti di questo progetto sono documentate in questo file.

## [1.3.0](https://github.com/trash-maker/diet-app-v2/compare/v1.2.0...v1.3.0) (2026-12-23)

### Funzionalità

* **web:** chiedi spazio persistente e spiega quando il browser è pieno ([57a4573](https://github.com/trash-maker/diet-app-v2/commit/57a4573f3952b18beb38c4a97f2edbde32b270de))
* **web:** mostra un riquadro alla volta dopo l'accesso ([7fcec50](https://github.com/trash-maker/diet-app-v2/commit/7fcec50b1ba741e869c6462f4baa7c6d5856f202))
* **web:** proponi di portare i dati della demo nell'account ([1ef74a9](https://github.com/trash-maker/diet-app-v2/commit/1ef74a991f3e72a777708de75f8c2e5bf35aed36))
* **web:** rendi l'app installabile e utilizzabile offline ([6944b78](https://github.com/trash-maker/diet-app-v2/commit/6944b78a900ccd329c01450c1be8aa55833dbca1))

## [1.2.0](https://github.com/trash-maker/diet-app-v2/compare/v1.1.0...v1.2.0) (2026-12-23)

### Funzionalità

* **web:** accedi con email e password, oltre che con il link ([2139fd3](https://github.com/trash-maker/diet-app-v2/commit/2139fd35082d4d2fdebd3e9bd6c85c4a627c680b))

## [1.1.0](https://github.com/trash-maker/diet-app-v2/compare/v1.0.0...v1.1.0) (2026-12-20)

### Funzionalità

* **db:** converte nel database i reparti di prima ([ceb2f9c](https://github.com/trash-maker/diet-app-v2/commit/ceb2f9c8d15c480819617e5f56a129dab0737306))
* **nutrition:** quindici reparti nell'ordine della spesa, con conversione dei vecchi ([bee14d7](https://github.com/trash-maker/diet-app-v2/commit/bee14d7bea312148afb82f6ba808e6ae7f8629f5))

## [1.0.0](https://github.com/trash-maker/diet-app-v2/compare/v0.1.0...v1.0.0) (2026-12-18)

### Funzionalità

* **nutrition:** ricerca delle ricette senza accenti, prima nel nome poi negli ingredienti ([9bad21a](https://github.com/trash-maker/diet-app-v2/commit/9bad21a1352c5d43dff90d7ddb5c1166f1dda70a))
* **web:** ricette, ricerca con conteggio, parola evidenziata e crea dal nome cercato ([639efbe](https://github.com/trash-maker/diet-app-v2/commit/639efbef32046d4871259393348d551e3c64ba51))
* **web:** scelta della ricetta nel pasto con le usate di recente in cima ([6e149be](https://github.com/trash-maker/diet-app-v2/commit/6e149be2c89fb9f57d76b629bda40124d7289aad))

## 0.1.0 (2026-12-18)

### Funzionalità

* **db:** schema Supabase con revisioni e regole RLS ([448c8f5](https://github.com/trash-maker/diet-app-v2/commit/448c8f594246264d04f222c58da13ce4f5ce5071))
* **db:** tabelle e funzioni nello schema dedicato diet_app ([cdba1cb](https://github.com/trash-maker/diet-app-v2/commit/cdba1cbfe6ceb6939f3cf9b06fc8890a5265c931))
* **nutrition:** aggiungi i pasti della giornata ([b8285a5](https://github.com/trash-maker/diet-app-v2/commit/b8285a59b9bfd96fcdecc209d9dec87831d9d3ed))
* **nutrition:** arrotonda per eccesso i pezzi nella lista della spesa ([5939692](https://github.com/trash-maker/diet-app-v2/commit/5939692a89d1e8d877813a745e7c4ce21d6b9480))
* **nutrition:** descrizione del pasto e piatti già in casa ([fe4c9aa](https://github.com/trash-maker/diet-app-v2/commit/fe4c9aa0d81073c33eaced5b70e7572f0acac63f))
* **nutrition:** l'unione della demo porta anche i prodotti aggiunti a mano ([ca1375f](https://github.com/trash-maker/diet-app-v2/commit/ca1375f4c05399dad0e47091ffd20d0acea2e120))
* **nutrition:** modella ricette, pasti per persona e lista della spesa ([78d7814](https://github.com/trash-maker/diet-app-v2/commit/78d7814177905d855da038cd190dd6f9f8d6ab76))
* **nutrition:** prodotti aggiunti a mano alla lista della spesa ([78fb1d8](https://github.com/trash-maker/diet-app-v2/commit/78fb1d85597040f7babf5fc0531927d24fed89b2))
* **nutrition:** unisci i dati con mergeAppData e isEmptyAppData ([9edbef8](https://github.com/trash-maker/diet-app-v2/commit/9edbef8a2739e7175ca2a2b2308efba1b85d9415))
* **sync:** motore di sincronizzazione local-first ([0c7d7d3](https://github.com/trash-maker/diet-app-v2/commit/0c7d7d31952ceee39236f7465078aa8760d5bc18))
* **sync:** reset del motore per ripartire da zero ([dc8ae72](https://github.com/trash-maker/diet-app-v2/commit/dc8ae721c2285aa6cf03234e86ccb1ab70521a28))
* **sync:** sincronizza descrizione del pasto e piatti già in casa ([42ed6f5](https://github.com/trash-maker/diet-app-v2/commit/42ed6f52e0ca6dfe6d381399a8ac02f6457555f6))
* **sync:** sincronizza i prodotti aggiunti a mano alla spesa ([193bfdf](https://github.com/trash-maker/diet-app-v2/commit/193bfdfd53882e2b9e34bae73f82600dd664a772))
* **web:** accesso con account e dati sincronizzati con Supabase ([15acc1e](https://github.com/trash-maker/diet-app-v2/commit/15acc1e192008678f6552c25c3c7d71d3fcb600b))
* **web:** aggiungi ed elimina prodotti extra nella spesa ([471c773](https://github.com/trash-maker/diet-app-v2/commit/471c7735e5e5d69aa150aae8c5aad65bf1525de7))
* **web:** descrizione e "già in casa" nei pasti e nella spesa ([af3bd71](https://github.com/trash-maker/diet-app-v2/commit/af3bd7144a29706eaec4f3adf5bc6e079220b114))
* **web:** famiglia con inviti, solo dal titolare ([7e00825](https://github.com/trash-maker/diet-app-v2/commit/7e008255709fcceb0a6b9006c6edece55e079fe8))
* **web:** footer con copyright 2026 trash-maker e invito a mettere una stella ([eb7e856](https://github.com/trash-maker/diet-app-v2/commit/eb7e856bdc9e091d1227f17238253c86604d5c47))
* **web:** messaggi chiari quando il link di accesso non parte ([dca4eea](https://github.com/trash-maker/diet-app-v2/commit/dca4eea374354a23f5cd3ff807d761b8a448e62a))
* **web:** modalità demo e sorgente dati intercambiabile ([e99b0c5](https://github.com/trash-maker/diet-app-v2/commit/e99b0c597d0a735d46df75c3ec649a95a88402af))
* **web:** realizza la landing page nella home ([eddc9ed](https://github.com/trash-maker/diet-app-v2/commit/eddc9ed33e239d4a8c9633df1eda2a7e29603fd8))
* **web:** realizza pianificazione, spesa, ricette e partecipanti ([d015727](https://github.com/trash-maker/diet-app-v2/commit/d0157279252836379b13d1ed2465ea0b92c224c7))

### Correzioni

* **nutrition:** l'unione della demo porta anche descrizione e piatti già in casa ([52d7996](https://github.com/trash-maker/diet-app-v2/commit/52d7996ff37417d716c7ab89ce63978e0010dcbf))
* **web:** dopo l'uscita non riscrivere la copia locale dell'account ([0d608b3](https://github.com/trash-maker/diet-app-v2/commit/0d608b3feb155d2fece605c3412f6fd7a93750a1))
* **web:** ritocchi alla resa mobile ([9f9ef13](https://github.com/trash-maker/diet-app-v2/commit/9f9ef13288a96f819db8542c6b0bd0ccbd952032))
* **web:** selettore della settimana a tutta larghezza sui telefoni ([877dc78](https://github.com/trash-maker/diet-app-v2/commit/877dc78776fa750c5ec79803545e805e4c76e69c))
* **web:** settimana come agenda sui telefoni e striscia dei giorni a tutta larghezza ([cf885c5](https://github.com/trash-maker/diet-app-v2/commit/cf885c5acd03c7737726279673b2db54423dd138))
* **web:** spaziature della settimana su telefono ([41926a1](https://github.com/trash-maker/diet-app-v2/commit/41926a11613feee05504b9582ead90cc20ac8607))
