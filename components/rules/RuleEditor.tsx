'use client';

import { motion } from 'framer-motion';
import { useId, useState, type CSSProperties } from 'react';
import { RiskIndicator } from '@/components/shared/RiskIndicator';
import { Button } from '@/components/ui/Button';
import { expand } from '@/lib/motion';
import { ruleDisplay, statusFor } from '@/lib/risk';
import type { RiskRule, RuleEvaluation } from '@/lib/types';

interface RuleEditorProps {
  rule: RiskRule;
  evaluation?: RuleEvaluation;
  subjectLabel: string;
  onCancel: () => void;
  onSave: (value: number) => void;
}

function snap(v: number, rule: RiskRule) {
  const clamped = Math.min(rule.max, Math.max(rule.min, v));
  const stepped = Math.round((clamped - rule.min) / rule.step) * rule.step + rule.min;
  return Number(stepped.toFixed(rule.decimals));
}

export function RuleEditor({ rule, evaluation, subjectLabel, onCancel, onSave }: RuleEditorProps) {
  const inputId = useId();
  const [value, setValue] = useState(rule.value);
  const [text, setText] = useState(rule.value.toFixed(rule.decimals));
  const current = evaluation?.current ?? 0;
  const util = rule.direction === 'max' ? current / value : current > 0 ? value / current : 0;
  const status = statusFor(util);
  const fill = ((value - rule.min) / (rule.max - rule.min)) * 100;
  const changed = value !== rule.value;
  const unit = rule.unit === 'x' ? 'x' : rule.unit;

  const commitText = () => {
    const parsed = Number.parseFloat(text.replace(/[^0-9.]/g, ''));
    const next = Number.isFinite(parsed) ? snap(parsed, rule) : rule.value;
    setValue(next);
    setText(next.toFixed(rule.decimals));
  };

  const nudge = (dir: 1 | -1) => {
    const next = snap(value + dir * rule.step, rule);
    setValue(next);
    setText(next.toFixed(rule.decimals));
  };

  return (
    <motion.div variants={expand} initial="hidden" animate="show" exit="exit">
      <form
        className="mx-5 mb-5 rounded-xl border border-line bg-bg p-4 sm:mx-6 sm:p-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (changed) onSave(value);
        }}
      >
        <div className="flex flex-col gap-5 md:flex-row md:items-end">
          <div className="flex-1">
            <label htmlFor={inputId} className="text-[12px] text-faint">
              {rule.direction === 'max' ? 'Limit' : 'Minimum'}
            </label>
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => nudge(-1)}
                className="flex size-11 items-center justify-center rounded-lg border border-line text-muted transition-colors hover:border-line-strong hover:text-ink sm:size-9"
                aria-label="Decrease"
              >
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
                  <path d="M2 6h8" stroke="currentColor" strokeWidth="1.5" />
                </svg>
              </button>
              <div className="relative">
                <input
                  id={inputId}
                  inputMode="decimal"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onBlur={commitText}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitText();
                  }}
                  className="h-11 w-[128px] rounded-lg border border-line bg-surface pl-3 pr-10 text-[16px] tabular-nums text-ink outline-none transition-colors focus:border-primary/60 sm:h-9 sm:w-[120px] sm:text-[15px]"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[13px] text-faint">{unit}</span>
              </div>
              <button
                type="button"
                onClick={() => nudge(1)}
                className="flex size-11 items-center justify-center rounded-lg border border-line text-muted transition-colors hover:border-line-strong hover:text-ink sm:size-9"
                aria-label="Increase"
              >
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
                  <path d="M2 6h8M6 2v8" stroke="currentColor" strokeWidth="1.5" />
                </svg>
              </button>
            </div>
            <input
              type="range"
              aria-label={`${rule.name} slider`}
              min={rule.min}
              max={rule.max}
              step={rule.step}
              value={value}
              onChange={(e) => {
                const v = snap(Number(e.target.value), rule);
                setValue(v);
                setText(v.toFixed(rule.decimals));
              }}
              className="range mt-4"
              style={{ '--fill': `${fill}%` } as CSSProperties}
            />
            <div className="flex justify-between text-[12px] tabular-nums text-faint">
              <span>{ruleDisplay(rule.min, rule.unit, rule.decimals)}</span>
              <span>{ruleDisplay(rule.max, rule.unit, rule.decimals)}</span>
            </div>
          </div>

          <div className="md:w-[300px]">
            <p className="text-[12px] text-faint">With this {rule.direction === 'max' ? 'limit' : 'minimum'}</p>
            <div className="mt-2 flex items-center gap-3">
              <RiskIndicator status={status} />
              <span className="text-[13px] tabular-nums text-muted">{Math.round(util * 100)}% of limit used</span>
            </div>
            <p className="mt-2 text-[12.5px] leading-5 text-faint">
              Measured on {subjectLabel}. Takes effect on the next check for every open and future position.
            </p>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2 border-t border-line pt-4">
          <Button variant="ghost" size="sm" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" type="submit" disabled={!changed}>
            Save rule
          </Button>
        </div>
      </form>
    </motion.div>
  );
}
