import { describe, expect, it } from "vitest";
import en from "@/i18n/locales/en.json";
import zh from "@/i18n/locales/zh.json";
import { isForkLocaleKeyExempt } from "@/config/forkOnlyLocaleKeys";

const localeFiles = import.meta.glob<Record<string, unknown>>(
  "../../src/i18n/locales/*.json",
  { eager: true, import: "default" },
);

function leaf(tree: unknown, path: string[]): unknown {
  return path.reduce<unknown>(
    (node, key) =>
      node && typeof node === "object"
        ? (node as Record<string, unknown>)[key]
        : undefined,
    tree,
  );
}

/** 引导第「添加供应商」一步的说明：左键直接添加自定义，右键从全部预设里选 */
const TOUR_ADD_BODY: Record<string, string> = {
  en: "Left-click to add a custom provider. Right-click to pick from all presets—common services only need your API key.",
  zh: "左键点这里直接添加自定义供应商；右键点击可以从全部预设中选择，常见服务商选中后只需填入 API Key。",
  "zh-TW":
    "左鍵點這裡直接新增自訂供應商；右鍵點擊可以從全部預設中選擇，常見服務商選中後只需填入 API Key。",
  ja: "左クリックでカスタムプロバイダーを追加します。右クリックすると全プリセットから選べます。主要なサービスは選んで API Key を入力するだけで設定できます。",
  ko: "왼쪽 클릭으로 사용자 지정 공급자를 추가합니다. 오른쪽 클릭하면 전체 프리셋에서 선택할 수 있으며, 주요 서비스는 선택 후 API 키만 입력하면 됩니다.",
  de: "Klicken Sie hier, um einen eigenen Anbieter hinzuzufügen. Mit einem Rechtsklick wählen Sie aus allen Voreinstellungen – bei gängigen Diensten genügt das Einfügen des API-Schlüssels.",
  ru: "Нажмите здесь, чтобы добавить собственного провайдера. Правый клик открывает все пресеты — для популярных сервисов достаточно вставить API-ключ.",
  tr: "Özel bir sağlayıcı eklemek için sol tıklayın. Sağ tıklama tüm ön ayarları açar; yaygın hizmetler için bir ön ayar seçip API anahtarınızı yapıştırmanız yeterlidir.",
};

describe("「添加供应商」左 / 右键的文案", () => {
  it.each(Object.entries(localeFiles))(
    "%s 的 tutorial.add.body 讲的是左键自定义、右键选预设",
    (file, tree) => {
      const locale = file.split("/").pop()?.replace(".json", "") ?? "";
      expect(locale in TOUR_ADD_BODY).toBe(true);
      expect(leaf(tree, ["tutorial", "add", "body"])).toBe(
        TOUR_ADD_BODY[locale as keyof typeof TOUR_ADD_BODY],
      );
    },
  );

  it("8 个语种都写到了", () => {
    expect(Object.keys(TOUR_ADD_BODY).sort()).toEqual(
      Object.keys(localeFiles)
        .map((file) => file.split("/").pop()?.replace(".json", ""))
        .sort(),
    );
  });

  it("悬停提示只随 en / zh 维护，并登记为 fork 专属键", () => {
    const tip = (tree: unknown) => leaf(tree, ["provider", "addProviderTip"]);
    expect(tip(en)).toBe(
      "Left-click: custom provider · Right-click: pick a preset",
    );
    expect(tip(zh)).toBe("左键：自定义供应商 · 右键：选择预设");
    expect(isForkLocaleKeyExempt("provider.addProviderTip")).toBe(true);
    for (const [file, tree] of Object.entries(localeFiles)) {
      if (file.endsWith("/en.json") || file.endsWith("/zh.json")) continue;
      expect(tip(tree), file).toBeUndefined();
    }
  });
});
