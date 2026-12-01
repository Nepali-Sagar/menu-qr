import { getLocalizedText } from "./types";

type LocalizedMenuTextProps = {
  className?: string;
  english: string | null;
  ariaHidden?: boolean;
  initialOnly?: boolean;
  nepali: string | null;
};

function getDisplayText(text: string, initialOnly: boolean) {
  return initialOnly ? Array.from(text)[0] ?? "" : text;
}

export function LocalizedMenuText({
  ariaHidden = false,
  className = "",
  english,
  initialOnly = false,
  nepali,
}: LocalizedMenuTextProps) {
  const englishText = getLocalizedText(english, null, "en");
  const nepaliText = getLocalizedText(english, nepali, "ne");

  return (
    <>
      {englishText && (
        <span
          aria-hidden={ariaHidden}
          className={`menu-language-text menu-language-en ${className}`}
          lang={englishText.lang}
        >
          {getDisplayText(englishText.text, initialOnly)}
        </span>
      )}
      {nepaliText && (
        <span
          aria-hidden={ariaHidden}
          className={`menu-language-text menu-language-ne ${
            nepaliText.lang === "ne" ? "menu-devanagari" : ""
          } ${className}`}
          lang={nepaliText.lang}
        >
          {getDisplayText(nepaliText.text, initialOnly)}
        </span>
      )}
    </>
  );
}
