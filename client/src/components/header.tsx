import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Plus, UserCircle } from "lucide-react";

interface HeaderProps {
  title: string;
  description?: string;
  onSearch?: (query: string) => void;
  onAddClick?: () => void;
  addButtonText?: string;
}

export default function Header({ 
  title, 
  description, 
  onSearch, 
  onAddClick, 
  addButtonText = "Add" 
}: HeaderProps) {
  return (
    <header className="bg-white shadow-sm border-b p-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-roboto font-bold text-text-primary">{title}</h1>
          {description && (
            <p className="text-gray-600 mt-1">{description}</p>
          )}
        </div>
        <div className="flex items-center space-x-4">
          {onSearch && (
            <div className="relative">
              <Input
                type="text"
                placeholder="Quick member search..."
                className="pl-10 pr-4 py-2 w-64 focus:ring-2 focus:ring-primary focus:border-transparent"
                onChange={(e) => onSearch(e.target.value)}
              />
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            </div>
          )}
          {onAddClick && (
            <Button 
              onClick={onAddClick}
              className="bg-primary text-white hover:bg-primary/90 font-medium"
            >
              <Plus className="w-4 h-4 mr-2" />
              {addButtonText}
            </Button>
          )}
          <div className="flex items-center space-x-2">
            <UserCircle className="h-8 w-8 text-gray-400" />
            <span className="text-sm font-medium">Admin User</span>
          </div>
        </div>
      </div>
    </header>
  );
}
