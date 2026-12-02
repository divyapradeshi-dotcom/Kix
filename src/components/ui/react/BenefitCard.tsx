import React from 'react';
import { Lock, RotateCcw, Truck } from 'lucide-react';
import type { MemberPerkItem } from '../../../data/mock';

export interface BenefitCardProps {
  perk: MemberPerkItem;
}

/** Member benefit card rendered with design system surface and Lucide icon tokens. */
export function BenefitCard({ perk }: BenefitCardProps) {
  const Icon =
    perk.icon === 'truck' ? Truck : perk.icon === 'rotate' ? RotateCcw : Lock;

  return (
    <div className="kix-benefit-card">
      <span className="kix-benefit-icon" aria-hidden="true">
        <Icon size={22} strokeWidth={1.75} />
      </span>
      <div>
        <h3 className="kix-benefit-title">{perk.title}</h3>
        <p className="kix-benefit-sub">{perk.description}</p>
      </div>
    </div>
  );
}
