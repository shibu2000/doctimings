import React from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { breadcrumbSchema } from "@/lib/seo";
import { JsonLd } from "@/components/directory/JsonLd";

export interface Crumb {
  name: string;
  path: string;
}

export const Breadcrumbs: React.FC<{ items: Crumb[]; label: string }> = ({ items, label }) => (
  <>
    <JsonLd data={breadcrumbSchema(items)} />
    <nav aria-label={label} className="text-xs text-muted">
      <ol className="flex flex-wrap items-center gap-x-1 gap-y-0.5">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li key={item.path} className="flex items-center gap-1 min-w-0">
              {last ? (
                <span aria-current="page" className="font-semibold text-ink truncate max-w-60">
                  {item.name}
                </span>
              ) : (
                <>
                  <Link href={item.path} className="inline-flex items-center min-h-8 rounded-md hover:text-primary-dark underline-offset-2 hover:underline">
                    {item.name}
                  </Link>
                  <ChevronRight className="size-3 text-subtle shrink-0" aria-hidden="true" />
                </>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  </>
);
