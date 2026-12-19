'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

interface CustomPaginationProps {
  totalItems: number;
  currentPage: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
  onItemsPerPageChange?: (size: number) => void;
  pageSizeOptions?: number[];
  itemName?: string; // e.g. "nhân sự", "sự kiện", "mục"
}

export const CustomPagination: React.FC<CustomPaginationProps> = ({
  totalItems,
  currentPage,
  itemsPerPage,
  onPageChange,
  onItemsPerPageChange,
  pageSizeOptions = [10, 20, 50, 100],
  itemName,
}) => {
  const { t } = useI18n();
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const activePage = Math.min(currentPage, totalPages);
  
  const startIndex = totalItems === 0 ? 0 : (activePage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, totalItems);

  // Dynamically include current itemsPerPage in options if not already present
  const options = pageSizeOptions.includes(itemsPerPage)
    ? pageSizeOptions
    : [...pageSizeOptions, itemsPerPage].sort((a, b) => a - b);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-zinc-100 dark:border-zinc-900/60 pt-6">
      
      {/* Records info & Page size selection */}
      <div className="flex flex-wrap items-center gap-4.5">
        <p className="text-xxs text-zinc-400">
          {t('common.showing')} <strong className="text-zinc-700 dark:text-zinc-300 font-medium">{totalItems === 0 ? 0 : startIndex + 1}</strong> {t('common.paginationTo')}{' '}
          <strong className="text-zinc-700 dark:text-zinc-300 font-medium">{endIndex}</strong>{' '}
          {t('common.paginationOf')} <strong className="text-zinc-700 dark:text-zinc-300 font-medium">{totalItems}</strong> {itemName ?? t('common.defaultItemName')}
        </p>

        {onItemsPerPageChange && (
          <div className="flex items-center gap-1.5 border-l border-zinc-200 dark:border-zinc-800 pl-4.5">
            <span className="text-[10px] text-zinc-400 font-semibold uppercase tracking-wider">{t('common.perPage')}</span>
            <Select
              value={String(itemsPerPage)}
              onValueChange={(val) => {
                onItemsPerPageChange(Number(val));
              }}
            >
              <SelectTrigger className="w-16 h-7 rounded-lg border-zinc-200 dark:border-zinc-800 dark:bg-zinc-900/30 text-xxs px-2 py-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="dark:bg-zinc-950 dark:border-zinc-800 text-xxs min-w-[60px]">
                {options.map((option) => (
                  <SelectItem key={option} value={String(option)}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {/* Page Navigation Buttons */}
      <div className="flex items-center gap-1.5">
        <Button
          variant="outline"
          size="icon-sm"
          disabled={activePage === 1}
          onClick={() => onPageChange(Math.max(activePage - 1, 1))}
          className="h-8 w-8 rounded-lg border-zinc-200 dark:border-zinc-800 disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
          <Button
            key={pageNum}
            variant={activePage === pageNum ? 'default' : 'outline'}
            onClick={() => onPageChange(pageNum)}
            className={`h-8 w-8 rounded-lg text-xxs font-semibold p-0 ${
              activePage === pageNum
                ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 hover:bg-zinc-800'
                : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900'
            }`}
          >
            {pageNum}
          </Button>
        ))}

        <Button
          variant="outline"
          size="icon-sm"
          disabled={activePage === totalPages}
          onClick={() => onPageChange(Math.min(activePage + 1, totalPages))}
          className="h-8 w-8 rounded-lg border-zinc-200 dark:border-zinc-800 disabled:opacity-40"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

    </div>
  );
};
