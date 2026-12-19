export function Erro({ texto }: { texto: string }) {
  return texto ? (
    <p role="alert" className="text-sm font-medium text-down-texto">
      {texto}
    </p>
  ) : null
}
