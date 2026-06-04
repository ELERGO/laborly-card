# Laborly Card · Lovelace custom card

Custom Lovelace card pour [l'intégration Laborly](https://github.com/elergo/laborly-homeassistant). Rendu LitElement, héritage thème HA, preview dans la card picker.

## Installation via HACS

1. Installe d'abord [l'intégration Laborly](https://github.com/elergo/laborly-homeassistant) (instructions là-bas).
2. HACS → ⋮ → Custom Repositories
3. URL : `https://github.com/elergo/laborly-card`
4. Catégorie : Dashboard
5. → Add
6. Recherche "Laborly Card" → Download
7. La resource Lovelace est ajoutée automatiquement.
8. Édite ton dashboard → Add Card → "Laborly" → preview

## Configuration

```yaml
type: custom:laborly-card
entity_prefix: sensor.laborly  # adapter si tu as un suffix custom
```

## Rendu

- Header marque Laborly (palette ocean)
- 3 KPI cards : aujourd'hui / 7j / 30j (valeur + minutes)
- Sparkline 7 derniers jours
- Top 5 catégories
- Bar segmentée "pour qui" (foyer / enfants / bébés / personnes âgées / toi)
- Grille composition foyer + invitations restantes
- Bloc dernière tâche

## License

MIT
