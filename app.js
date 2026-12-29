// Download PNG Card (Red & Black Theme)
document.getElementById('download-card-btn').addEventListener('click', () => {
  if (!currentUser) return;
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 460;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);

  ctx.fillStyle = '#ef4444';
  ctx.fillRect(46, 46, 275, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px monospace';
  ctx.fillText(computeArchetype(currentUser, currentRepos), 58, 68);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 42px sans-serif';
  ctx.fillText(currentUser.name || currentUser.login, 46, 138);

  ctx.fillStyle = '#f87171';
  ctx.font = 'bold 24px monospace';
  ctx.fillText(`@${currentUser.login}`, 46, 174);

  ctx.fillStyle = '#a1a1aa';
  ctx.font = '20px sans-serif';
  const bioLine = (currentUser.bio || 'Building software in public on GitHub.').slice(0, 68);
  ctx.fillText(bioLine, 46, 224);

  const totalStars = currentRepos.reduce((s, r) => s + r.stargazers_count, 0);
  const stats = [
    ['REPOS', formatCompact(currentUser.public_repos)],
    ['FOLLOWERS', formatCompact(currentUser.followers)],
    ['STARS', formatCompact(totalStars)]
  ];

  stats.forEach(([label, val], idx) => {
    const x = 46 + idx * 270;
    ctx.fillStyle = '#18181d';
    ctx.fillRect(x, 275, 245, 120);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, 275, 245, 120);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 36px sans-serif';
    ctx.fillText(val, x + 20, 332);
    ctx.fillStyle = '#f87171';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(label, x + 20, 368);
  });

  const link = document.createElement('a');
  link.download = `devcard-${currentUser.login}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
});