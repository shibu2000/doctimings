import { useState } from 'react';
import { Check, Copy, ExternalLink, Printer } from 'lucide-react';
import { hiddenReason, type Listable, type ListingKind } from '../../lib/publicUrls';
import { Button } from '../ui/Button';
import { Card, CardHeader } from '../ui/Layout';

const openInNewTab = (url: string) => window.open(url, '_blank', 'noopener,noreferrer');

export const PublicPageCard = ({ record, kind, url, posterUrl }: { record: Listable; kind: ListingKind; url: string; posterUrl?: string }) => {
  const [copied, setCopied] = useState(false);
  const reason = hiddenReason(record, kind);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Card>
      <CardHeader title="Public page" />
      <div className="px-5 pb-4 space-y-3">
        {reason ? (
          <p className="text-sm text-subtle">{reason}</p>
        ) : (
          <>
            <p className="text-xs text-subtle break-all select-all">{url}</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" icon={<ExternalLink className="w-3.5 h-3.5" />} onClick={() => openInNewTab(url)}>
                View public page
              </Button>
              <Button variant="outline" size="sm" icon={copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />} onClick={copy}>
                {copied ? 'Copied' : 'Copy link'}
              </Button>
              {posterUrl && (
                <Button variant="outline" size="sm" icon={<Printer className="w-3.5 h-3.5" />} onClick={() => openInNewTab(posterUrl)}>
                  Poster
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    </Card>
  );
};
