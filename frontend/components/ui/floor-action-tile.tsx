"use client";

import { RightOutlined } from "@ant-design/icons";
import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { palette } from "@/theme/palette";

interface FloorActionTileProps {
  href: string;
  icon: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  badge?: ReactNode;
}

export function FloorActionTile({ href, icon, title, description, badge }: FloorActionTileProps) {
  return (
    <Link
      href={href}
      className="group flex min-h-24 items-center gap-4 rounded-xl border p-4 no-underline transition-[border-color,box-shadow] hover:border-[var(--erp-color-primary)] hover:shadow-[0_6px_16px_rgba(7,12,24,0.06)]"
      style={{ background: palette.paper[0], borderColor: palette.paper[300], color: palette.ink[900] }}
    >
      <span
        aria-hidden="true"
        className="flex size-12 shrink-0 items-center justify-center rounded-xl text-2xl"
        style={{ background: palette.blue[50], color: palette.blue[500] }}
      >
        {icon}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-lg font-semibold leading-snug">{title}</span>
        {description !== undefined && (
          <span className="text-sm" style={{ color: palette.ink[600] }}>
            {description}
          </span>
        )}
      </span>
      {badge}
      <RightOutlined aria-hidden="true" style={{ color: palette.ink[400] }} />
    </Link>
  );
}
