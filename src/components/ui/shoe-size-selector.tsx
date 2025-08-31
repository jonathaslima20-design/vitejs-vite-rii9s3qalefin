import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { X } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

interface ShoeSizeSelectorProps {
  value: string[];
  onChange: (sizes: string[]) => void;
}

// Generate shoe sizes from 33 to 48
const SHOE_SIZES = Array.from({ length: 16 }, (_, i) => (33 + i).toString());

export function ShoeSizeSelector({ value = [], onChange }: ShoeSizeSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);

  const toggleSize = (size: string) => {
    if (value.includes(size)) {
      onChange(value.filter(s => s !== size));
    } else {
      onChange([...value, size]);
    }
  };

  const clearAll = () => {
    onChange([]);
  };

  return (
    <div className="space-y-4">
      {/* Selected Sizes */}
      {value.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-medium">
              Tamanhos Selecionados ({value.length})
            </Label>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clearAll}
              className="text-xs h-6"
            >
              Limpar Todos
            </Button>
          </div>
          <div className="flex flex-wrap gap-1">
            {value.sort((a, b) => parseInt(a) - parseInt(b)).map((size) => (
              <Badge key={size} variant="secondary" className="flex items-center gap-1 text-xs">
                {size}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-3 w-3 p-0 hover:bg-destructive hover:text-destructive-foreground"
                  onClick={() => toggleSize(size)}
                >
                  <X className="h-2 w-2" />
                </Button>
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Size Grid */}
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger asChild>
          <Button
            variant="ghost"
            className="w-full justify-between p-2 h-auto"
            type="button"
          >
            <span className="text-sm font-medium text-muted-foreground">
              Numeração de Calçados (33-48)
            </span>
            {isOpen ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-2">
          <div className="grid grid-cols-8 gap-2 p-2 bg-muted/30 rounded-lg">
            {SHOE_SIZES.map((size) => (
              <Button
                key={size}
                type="button"
                variant={value.includes(size) ? "default" : "outline"}
                size="sm"
                onClick={() => toggleSize(size)}
                className="h-8 w-8 p-0 text-xs"
              >
                {size}
              </Button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Clique nos números para selecionar os tamanhos disponíveis
          </p>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}