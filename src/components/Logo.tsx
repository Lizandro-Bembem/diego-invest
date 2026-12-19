/** public/logo.png é a logo original com fundo transparente; usada como máscara, acompanha a cor do tema. */
export function Logo({ className = 'h-9' }: { className?: string }) {
  return (
    <span
      role="img"
      aria-label="Diego Invest"
      className={`inline-block aspect-[528/440] bg-ink [mask:url(/logo.png)_center/contain_no-repeat] ${className}`}
    />
  )
}
