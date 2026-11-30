
type HankoProps = {
  text?: string;
  label?: string;
};

export function Hanko({
  text = "選",
  label = "Elegido por el fundador"
}: HankoProps) {
  return (
    <div className="inline-flex items-center gap-2">
      <span
        aria-hidden="true"
        className="
          w-10 h-10 border-2 border-shu text-shu
          flex items-center justify-center
          font-japanese text-xl rotate-[-4deg]
        "
      >
        {text}
      </span>

      <span className="text-[10px] uppercase tracking-widest">
        {label}
      </span>
    </div>
  );
}
