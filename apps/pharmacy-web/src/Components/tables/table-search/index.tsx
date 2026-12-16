import { Search } from 'lucide-react';
import {
    AnimatedSearchInput,
    buildSearchPhrases,
} from '@/Components/ui/AnimatedSearchInput';

export interface TableSearchProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    placeholders?: string[];
    className?: string;
}

export default function TableSearch({
    value,
    onChange,
    placeholder = 'Search...',
    placeholders,
    className = '',
}: TableSearchProps) {
    const resolvedPlaceholder = placeholders?.[0] ?? placeholder;

    return (
        <div className={`relative w-full sm:w-[320px] max-w-full ${className}`}>
            <AnimatedSearchInput
                type="text"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={resolvedPlaceholder}
                icon={<Search size={14} />}
                wrapperClassName="h-[32px] rounded-[4px]"
                className="h-[32px] rounded-[4px] text-[12.5px] pl-9 pr-3"
            />
        </div>
    );
}

