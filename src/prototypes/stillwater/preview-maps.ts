// Dev server only. Keep the glob outside the production dependency graph.
export default import.meta.glob<string>('./scans/*/*.{png,jpg,jpeg,webp}', {
  query: '?url',
  import: 'default',
  eager: true,
});
