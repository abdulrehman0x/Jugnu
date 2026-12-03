import React from 'react';
import { ScaffoldingStage } from '../../types/learning';

interface NastaliqTextProps {
  voweled: string;
  plain: string;
  roman?: string;
  scaffolding: ScaffoldingStage;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  align?: 'start' | 'center' | 'end';
  hideRoman?: boolean;
  className?: string;
  romanClassName?: string;
}

const SIZE_CLASSES: Record<NonNullable<NastaliqTextProps['size']>, string> = {
  sm: 'text-lg sm:text-xl nastaliq-compact',
  md: 'text-xl sm:text-2xl nastaliq-text',
  lg: 'text-2xl sm:text-3xl nastaliq-text',
  xl: 'text-3xl sm:text-4xl nastaliq-text',
};

const ALIGN_CLASSES: Record<NonNullable<NastaliqTextProps['align']>, string> = {
  start: 'text-start items-start',
  center: 'text-center items-center',
  end: 'text-end items-end',
};

export const NastaliqText: React.FC<NastaliqTextProps> = ({
  voweled,
  plain,
  roman,
  scaffolding,
  size = 'md',
  align = 'start',
  hideRoman = false,
  className = '',
  romanClassName = '',
}) => {
  const scriptToRender = scaffolding === 1 ? voweled : plain;
  const showRoman = !hideRoman && Boolean(roman) && scaffolding !== 3;

  return (
    <div className={`flex flex-col gap-1 overflow-visible ${ALIGN_CLASSES[align]} ${className}`}>
      <p
        dir="rtl"
        lang="pa-Arab"
        className={`w-full font-normal text-[#1C1917] select-text ${SIZE_CLASSES[size]}`}
      >
        {scriptToRender}
      </p>
      {showRoman && (
        <p
          dir="ltr"
          className={`font-sans text-sm font-medium text-[#57534E] leading-relaxed ${romanClassName}`}
        >
          {roman}
        </p>
      )}
    </div>
  );
};
