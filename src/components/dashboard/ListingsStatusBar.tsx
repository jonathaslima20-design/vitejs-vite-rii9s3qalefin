import { GripVertical, ArrowUpDown, CheckSquare, Square } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';

interface ListingsStatusBarProps {
  filteredProductsLength: number;
  totalProductsLength: number;
  categoryFilter: string;
  allSelected: boolean;
  selectedProductsSize: number;
  isDragMode: boolean;
  canReorder: boolean;
  isReorderModeActive: boolean;
  onSelectAll: (checked: boolean) => void;
}

export function ListingsStatusBar({
  filteredProductsLength,
  totalProductsLength,
  categoryFilter,
  allSelected,
  selectedProductsSize,
  isDragMode,
  canReorder,
  isReorderModeActive,
  onSelectAll,
}: ListingsStatusBarProps) {
  return (
    <div className="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
      <div className="text-sm text-muted-foreground flex items-center gap-4">
        {/* Select All Checkbox */}
        {filteredProductsLength > 0 && !isDragMode && (
          <div className="flex items-center gap-2">
            <Checkbox
              checked={allSelected}
              onCheckedChange={onSelectAll}
              className="border-2"
            />
            <span className="text-xs">
              {allSelected ? 'Desmarcar todos' : 'Selecionar todos'}
            </span>
          </div>
        )}
        
        {filteredProductsLength} de {totalProductsLength} produtos
        {categoryFilter !== 'todas' && (
          <span className="ml-2">
            • Categoria: <Badge variant="outline">{categoryFilter}</Badge>
          </span>
        )}
      </div>
      
      {/* Reorder Mode Info */}
      {isDragMode && (
        <div className="text-xs text-muted-foreground flex items-center bg-blue-50 dark:bg-blue-950 px-3 py-1 rounded-full">
          <GripVertical className="h-3 w-3 mr-1" />
          Arraste os cards para reordenar
        </div>
      )}
      
      {/* Reorder Available Info */}
      {canReorder && !isReorderModeActive && (
        <div className="text-xs text-muted-foreground flex items-center bg-amber-50 dark:bg-amber-950 px-3 py-1 rounded-full">
          <ArrowUpDown className="h-3 w-3 mr-1" />
          Reordenação disponível para esta categoria
        </div>
      )}
    </div>
  );
}