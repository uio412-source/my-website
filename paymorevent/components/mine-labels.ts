import type {ComponentType} from 'react';
import {Bus, Coffee, Coins, Gift, Percent, Plane, Receipt, ShoppingBag, Ticket} from 'lucide-react';
import type {Card} from '@/lib/catalog-types';
import type {Field} from '@/lib/event-view';

export const nameOf = (c: Card) => c.familyName ?? c.name;
export const FIELD_ICON: Record<Field, ComponentType<{'aria-hidden'?: boolean}>> = {
  '쇼핑': ShoppingBag, '해외·여행': Plane, '외식·카페': Coffee, '생활·납부': Receipt, '교통·차': Bus,
  '문화·레저': Ticket, '페이·포인트': Coins, '무이자 할부': Percent, '기타': Gift,
};
