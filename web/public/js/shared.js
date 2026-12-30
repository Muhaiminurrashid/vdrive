(function () {
  if (localStorage.getItem('vdriveDark')) {
    document.documentElement.classList.add('dark');
  }

  window.toggleDark = function () {
    document.documentElement.classList.toggle('dark');
    localStorage.setItem(
      'vdriveDark',
      document.documentElement.classList.contains('dark') ? '1' : ''
    );
  };

  window.escapeHtml = function (s) {
    return (s + '').replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  };

  window.formatBytes = function (bytes) {
    if (!bytes) return '0 B';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  };

  window.fileTypeColor = function (name) {
    var ext = (name || '').split('.').pop().toLowerCase();
    var map = {
      pdf: '#C27A5C',
      ppt: '#D4A373',
      pptx: '#D4A373',
      xlsx: '#D4A373',
      doc: '#7EB89E',
      docx: '#7EB89E',
      mp4: '#9B7FC8',
      webm: '#9B7FC8',
      mov: '#9B7FC8',
      zip: '#6c6a64',
    };
    return map[ext] || '#8e8b82';
  };

  window.fileTypeLabel = function (name) {
    var ext = (name || '').split('.').pop().toLowerCase();
    var map = {
      pdf: 'PDF',
      pptx: 'PPT',
      ppt: 'PPT',
      docx: 'DOC',
      doc: 'DOC',
      mp4: 'VIDEO',
      webm: 'VIDEO',
      mov: 'VIDEO',
      mp3: 'AUDIO',
      wav: 'AUDIO',
      xlsx: 'XLS',
      zip: 'ZIP',
      jpg: 'IMG',
      jpeg: 'IMG',
      png: 'IMG',
      gif: 'IMG',
      webp: 'IMG',
      svg: 'IMG',
    };
    return map[ext] || 'FILE';
  };

  window.userErrorMessage = function (e) {
    var m = ((e && e.message) || '').toLowerCase();
    if (m.includes('permission')) return 'Permission denied';
    if (m.includes('unavailable') || m.includes('unauthenticated'))
      return 'Service unavailable. Try again.';
    if (m.includes('network') || m.includes('fetch') || m.includes('failed to fetch'))
      return 'Network error. Check your connection.';
    if (m.includes('too large')) return e.message || 'File too large';
    if (m.includes('delete failed')) return 'Delete failed';
    return 'Something went wrong';
  };

  window.previewTypes = {
    jpg: 1, jpeg: 1, png: 1, gif: 1, webp: 1, svg: 1, bmp: 1,
    mp4: 1, webm: 1, mov: 1, avi: 1, mkv: 1,
    mp3: 1, wav: 1, ogg: 1, m4a: 1,
    pdf: 1,
    txt: 1, md: 1, json: 1, xml: 1, csv: 1, log: 1,
    js: 1, ts: 1, py: 1, java: 1, kt: 1, cpp: 1, c: 1, h: 1,
    rs: 1, go: 1, rb: 1, php: 1, swift: 1, yaml: 1, yml: 1,
    toml: 1, ini: 1, cfg: 1, sql: 1, sh: 1, bat: 1, ps1: 1,
    html: 1, css: 1, scss: 1, less: 1,
  };

  window.openFilePreview = async function (f, proxyUrl, userId, onUnsupported) {
    if (!f || !f.b2FileName) return;
    var ext = f.name.split('.').pop().toLowerCase();
    if (!window.previewTypes[ext]) {
      if (typeof onUnsupported === 'function') onUnsupported(f);
      return;
    }

    var overlay = document.getElementById('previewOverlay');
    var c = document.getElementById('previewContent');
    if (!overlay || !c) return;

    c.innerHTML = '<div class="p-12 text-sm text-muted">Loading preview...</div>';
    overlay.classList.add('show');

    try {
      var payload = { fileName: f.b2FileName };
      if (userId) payload.userId = userId;
      var res = await fetch(proxyUrl + '/api/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        var body = await res.json().catch(function () {});
        throw new Error((body && body.error) || 'Preview failed');
      }

      if (ext === 'pdf') {
        var pdfBlob = await res.blob();
        c.innerHTML = '<embed src="' + URL.createObjectURL(pdfBlob) + '" type="application/pdf">';
        return;
      }
      if (['mp4', 'webm', 'mov', 'avi', 'mkv'].includes(ext)) {
        var vidBlob = await res.blob();
        c.innerHTML = '<video src="' + URL.createObjectURL(vidBlob) + '" controls autoplay></video>';
        return;
      }
      if (['mp3', 'wav', 'ogg', 'm4a'].includes(ext)) {
        var audBlob = await res.blob();
        c.innerHTML = '<audio src="' + URL.createObjectURL(audBlob) + '" controls autoplay></audio>';
        return;
      }
      if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp'].includes(ext)) {
        var imgBlob = await res.blob();
        c.innerHTML = '<img src="' + URL.createObjectURL(imgBlob) + '" alt="' + window.escapeHtml(f.name) + '">';
        return;
      }
      var text = await res.text();
      c.innerHTML = '<pre>' + window.escapeHtml(text) + '</pre>';
    } catch (e) {
      c.innerHTML = '<div class="p-12 text-center text-sm text-muted">Preview unavailable</div>';
    }
  };

  window.closePreview = function () {
    var overlay = document.getElementById('previewOverlay');
    var c = document.getElementById('previewContent');
    if (overlay) overlay.classList.remove('show');
    if (c) c.innerHTML = '';
  };
})();
