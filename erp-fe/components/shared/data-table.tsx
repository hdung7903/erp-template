import React, { useState } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import { CustomPagination } from '@/components/ui/custom-pagination';
import { tr } from '@/lib/i18n/runtime';

interface Column<T> {
  header: string;
  accessorKey: keyof T | string;
  cell?: (item: T) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  searchPlaceholder?: string;
  searchKey?: keyof T;
  pageSize?: number;
  itemName?: string; // e.g. "hợp đồng", "đơn phép"
}

export function DataTable<T>({
  columns,
  data,
  searchPlaceholder = tr('common.search2'),
  searchKey,
  pageSize: initialPageSize = 10,
  itemName = tr('common.records'),
}: DataTableProps<T>) {
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);

  // Reset to the first page when the search query or the record count changes
  // (adjusting state during render instead of in an effect).
  const [pageKey, setPageKey] = useState(`${searchQuery}|${data.length}`);
  const currentKey = `${searchQuery}|${data.length}`;
  if (pageKey !== currentKey) {
    setPageKey(currentKey);
    setCurrentPage(1);
  }

  // Filter data
  const filteredData = searchKey && searchQuery
    ? data.filter((item) => {
        const val = item[searchKey];
        if (typeof val === 'string') {
          return val.toLowerCase().includes(searchQuery.toLowerCase());
        }
        return false;
      })
    : data;

  // Paginate data
  const paginatedData = filteredData.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  return (
    <div className="space-y-4">
      {searchKey && (
        <div className="relative max-w-sm">
          <Search className="absolute top-2.5 left-3 h-4 w-4 text-zinc-400" />
          <Input
            placeholder={searchPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 dark:border-zinc-800 dark:bg-zinc-950/20 text-xs rounded-xl"
          />
        </div>
      )}

      <div className="rounded-xl border border-zinc-200 overflow-hidden dark:border-zinc-800">
        <Table>
          <TableHeader className="bg-zinc-50 dark:bg-zinc-900/40">
            <TableRow className="dark:border-zinc-800">
              {columns.map((column, idx) => (
                <TableHead key={idx} className="font-semibold text-zinc-600 dark:text-zinc-400">
                  {column.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedData.length > 0 ? (
              paginatedData.map((item, rowIdx) => (
                <TableRow key={rowIdx} className="hover:bg-zinc-50/50 dark:border-zinc-800 dark:hover:bg-zinc-900/10">
                  {columns.map((column, colIdx) => (
                    <TableCell key={colIdx} className="py-4 text-xs text-zinc-700 dark:text-zinc-300">
                      {column.cell
                        ? column.cell(item)
                        : (item[column.accessorKey as keyof T] as React.ReactNode)}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow className="dark:border-zinc-800">
                <TableCell colSpan={columns.length} className="h-24 text-center text-xs text-zinc-500 dark:text-zinc-400">
                  {tr('common.noDataFound')}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <CustomPagination
        totalItems={filteredData.length}
        currentPage={currentPage}
        itemsPerPage={pageSize}
        onPageChange={setCurrentPage}
        onItemsPerPageChange={setPageSize}
        itemName={itemName}
      />
    </div>
  );
}
