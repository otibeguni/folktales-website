import { useState } from 'react';

export default function BookPdfDownload({ src, title }: { src: string; title: string }) {
  const [downloading, setDownloading] = useState(false);
  const [failed, setFailed] = useState(false);

  const download = async () => {
    setDownloading(true);
    setFailed(false);
    try {
      const response = await fetch(src);
      if (!response.ok) throw new Error('Download failed');
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = url;
      link.download = title.toLowerCase().endsWith('.pdf') ? title : `${title}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setFailed(true);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <>
      <button type="button" className="design-badge design-badge--action" onClick={download} disabled={downloading}>
        <iconify-icon icon="lucide:download" width="16" height="16" aria-hidden="true" />
        {downloading ? 'Downloading…' : 'Download PDF'}
      </button>
      {failed && <a href={src} target="_blank" rel="noopener noreferrer" className="text-sm text-ink underline">Open PDF to download</a>}
    </>
  );
}
