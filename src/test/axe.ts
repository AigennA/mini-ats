import axe from 'axe-core'

// Kör axe mot en renderad komponent och returnerar regelbrotten som läsbar text,
// så att ett misslyckat test visar vad som är fel.
export async function axeViolations(container: Element): Promise<string[]> {
  const results = await axe.run(container, {
    rules: {
      // jsdom räknar inte ut färger; kontrast kontrolleras mot tokens i index.css.
      'color-contrast': { enabled: false },
      // Komponenter testas utan sidans landmärken runt sig.
      region: { enabled: false },
    },
  })
  return results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)
}
