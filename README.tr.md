# ofcskn eklentileri

[English](README.md)

## Hızlı başlangıç (30 saniye)

Kullandığınız aracı seçin. Aşağıdaki komutlar `intent-kit` eklentisini kurar. Diğer eklentiler için [kataloğa](README.md#catalogue) bakın.

**Chainabit**

```shellscript
git clone https://github.com/ofcskn/plugins.git && cd plugins
chainabit plugins add ./plugins/intent/intent-kit --to local --confirm-install
chainabit plugins activate plugin-intent-kit --confirm-activate
```

**Claude Code**

```shellscript
claude plugin marketplace add ofcskn/plugins
claude plugin install intent-kit@ofcskn-plugins
```

**Codex**

```shellscript
codex plugin marketplace add ofcskn/plugins
codex plugin add intent-kit@ofcskn-plugins
```

**Antigravity (`agy`)**

```shellscript
git clone https://github.com/ofcskn/plugins.git && cd plugins
agy plugin install ./plugins/intent/intent-kit
```

Ardından asıl hedefinizi asistana anlatın.

> “Yönetim kurulu için raporu yaz. Önce kurulun bu rapora dayanarak hangi kararı vereceğini belirle.”

Güncellemeler ve diğer kurulum seçenekleri için [Kurulum](#kurulum) bölümüne bakın.

## Kurulum

Aşağıdaki yöntemler eklentinin tamamını kurar. Yalnızca bazı becerileri kurmak için [diğer araçlar](#diğer-araçlar) bölümüne geçin.

### Chainabit

Chainabit, eklenti paketini (`chainabit-plugin.json`) bu depodan belirli bir commit'e sabitleyerek kurar. Siz etkinleştirene kadar paket devre dışı kalır. Etkinleştirme dosya, kabuk, ağ veya hesap erişimi vermez. Bu eklenti de bunların hiçbirini istemez.

```shellscript
chainabit plugins add https://github.com/ofcskn/plugins.git --to local \
  --revision <40-character-commit-sha> --path plugins/intent/intent-kit
# review the package, digest and requests it shows, then:
chainabit plugins add https://github.com/ofcskn/plugins.git --to local \
  --revision <40-character-commit-sha> --path plugins/intent/intent-kit --confirm-install
chainabit plugins activate plugin-intent-kit --confirm-activate
chainabit plugins status --local
```

Diğer kurulum seçenekleri

- **Bulut çalışma alanına tek bir beceri eklemek** için `chainabit skills add plugins/intent/intent-kit/skills/intent-to-report --to cloud` komutunu çalıştırın. Komut dosyaları gösterir ve ardından `--confirm` ile onay ister.
- **Beceri klasörlerini doğrudan kopyalamak** için kullanıcı düzeyinde `~/.chainabit/skills`, proje düzeyinde ise yalnızca güvendiğiniz klasörlerde `<repo>/.chainabit/skills` yolunu kullanın. Ayrıca içe aktarmanız gerekmez.

  ```shellscript
  node scripts/install-skills.mjs --plugin intent/intent-kit --target chainabit
  ```

Chao gerektiğinde beceriyi adıyla yükler. Her becerinin adını ve açıklamasının ilk 300 karakterini görür.

### Claude Code

```shellscript
claude plugin marketplace add ofcskn/plugins
claude plugin install intent-kit@ofcskn-plugins
```

Claude Code 2.1.275 ve üzeri sürümlerde tek adımda kurulum için `/plugin install intent-kit --marketplace ofcskn/plugins` kullanabilirsiniz. Bir oturum içinde sırasıyla `/plugin marketplace add ofcskn/plugins` ve `/plugin install intent-kit@ofcskn-plugins` komutlarını çalıştırın. Claude, açıklaması istekle eşleşen becerileri kendiliğinden çağırır. Bir beceriyi doğrudan çağırmak için `/intent-kit:intent-to-report`, güncelleme için `claude plugin marketplace update ofcskn-plugins` kullanın.

Eklentiyi ekibinizle paylaşmak için projenin `.claude/settings.json` dosyasına şu ayarları ekleyin.

```json
{
  "extraKnownMarketplaces": {
    "ofcskn-plugins": { "source": { "source": "github", "repo": "ofcskn/plugins" } }
  },
  "enabledPlugins": { "intent-kit@ofcskn-plugins": true }
}
```

**Claude uygulamaları ve API** için tek bir beceri klasörünü (örneğin `plugins/intent/intent-kit/skills/intent-to-report`) ZIP arşivine dönüştürün. *Settings → Capabilities → Skills* üzerinden veya Skills API ile yükleyin.

### Codex

```shellscript
codex plugin marketplace add ofcskn/plugins
codex plugin add intent-kit@ofcskn-plugins
```

Codex, eklenti kataloğunu `.agents/plugins/marketplace.json` dosyasından, eklentiyi ise `.codex-plugin/plugin.json` dosyasından okur. Beceriyi adıyla (`$intent-to-report`) çağırabilir veya açıklamasına göre seçimi Codex'e bırakabilirsiniz. Güncellemek için `codex plugin marketplace upgrade` komutunu çalıştırın.

Eklenti sistemi olmadan becerileri kullanıcınız için `~/.agents/skills` klasörüne veya depo içinde `.agents/skills` klasörüne kopyalayın.

```shellscript
node scripts/install-skills.mjs --plugin intent/intent-kit --target agents
```

### Antigravity (`agy`)

Antigravity eklentiyi `.antigravity-plugin/plugin.json` içeren klasörden yükler.

```shellscript
git clone https://github.com/ofcskn/plugins.git
agy plugin validate plugins/plugins/intent/intent-kit
agy plugin install plugins/plugins/intent/intent-kit
```

Becerileri doğrudan Agent Skills biçiminde de kurabilirsiniz. `agy` tüm çalışma alanları için `~/.agents/skills` klasörünü, tek bir çalışma alanı için ise `~/.gemini/skills` veya `.agents/skills` klasörünü okur.

```shellscript
node scripts/install-skills.mjs --plugin intent/intent-kit --target agents
```

Beceriler `/skills` listesinde ve `/` ile açılan otomatik tamamlama menüsünde görünür.

### Diğer araçlar

İstediğiniz beceri klasörlerini aracınızın beceriler dizinine kopyalayın. Bu işlem için `scripts/install-skills.mjs` betiğini kullanabilirsiniz. Node 18 veya üzeri yeterlidir.

```shellscript
node scripts/install-skills.mjs --plugin intent/intent-kit --target <agents|claude|chainabit|gemini|path> \
  [--only intent-to-brief,intent-to-report] [--force] [--dry-run]
```
