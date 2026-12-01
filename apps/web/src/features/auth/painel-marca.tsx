import Image from "next/image";

const DIFERENCIAIS = [
  { titulo: "Ágil", texto: "foco em ação e próximos passos" },
  { titulo: "Transparente", texto: "todos sabem a etapa atual" },
  { titulo: "Acolhedora", texto: "interface limpa que reduz a ansiedade" },
];

function IconeCheck() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5 shrink-0 fill-none"
      stroke="#8FDCBB"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12.5 11 15.5 16 9" />
    </svg>
  );
}

export function Marca({ claro = false }: { claro?: boolean }) {
  return (
    <div className="relative flex items-center gap-3">
      <div
        className={`flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[11px] bg-white p-1.5 ${
          claro
            ? "border border-slate-200"
            : "shadow-[0_2px_6px_rgba(0,0,0,0.15)]"
        }`}
      >
        <Image
          src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/logo.png`}
          alt="Logo FlowTCC"
          width={256}
          height={184}
          className="h-full w-full object-contain"
        />
      </div>
      <span className="font-[family-name:var(--font-poppins)] text-[19px] leading-none">
        <span
          className={`font-semibold italic ${claro ? "text-sapphire" : "text-white"}`}
        >
          Flow
        </span>
        <span
          className={`font-medium ${claro ? "text-slate-500" : "text-[#c9d6e6]"}`}
        >
          TCC
        </span>
      </span>
    </div>
  );
}

export function PainelMarca() {
  return (
    <div className="relative hidden min-w-[320px] flex-[1_1_480px] flex-col justify-between overflow-hidden bg-sapphire px-14 py-16 lg:flex">
      <div
        aria-hidden="true"
        className="absolute -right-[120px] -top-[120px] h-[360px] w-[360px] rounded-full bg-[radial-gradient(circle,rgba(14,138,95,0.35)_0%,rgba(14,138,95,0)_70%)]"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-[160px] -left-[100px] h-[320px] w-[320px] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.06)_0%,rgba(255,255,255,0)_70%)]"
      />

      <Marca />

      <div className="relative max-w-[420px]">
        <h1 className="mb-4 text-4xl font-semibold leading-tight text-white">
          O lugar onde o seu TCC flui.
        </h1>
        <p className="mb-8 text-[15px] leading-[1.6] text-[#c9d6e6]">
          Sem versão perdida no e-mail, sem grupo de WhatsApp recriado a cada
          semestre. Um único fluxo, do primeiro capítulo até a defesa.
        </p>
        <div className="flex flex-col gap-[14px]">
          {DIFERENCIAIS.map((item) => (
            <div key={item.titulo} className="flex items-center gap-2.5">
              <IconeCheck />
              <span className="text-sm text-white">
                <strong className="font-semibold">{item.titulo}</strong> —{" "}
                {item.texto}
              </span>
            </div>
          ))}
        </div>
      </div>

      <p className="relative text-xs text-[#8296b5]">
        Universidade de Vila Velha · Sistema de Gestão de TCC
      </p>
    </div>
  );
}
