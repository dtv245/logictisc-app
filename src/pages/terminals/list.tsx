import { CreateButton } from "@refinedev/antd";

import { ResourceListToolbar } from "@/components/crud/ResourceListToolbar";
import { TerminalCardGrid } from "@/components/terminals/TerminalCardGrid";
import { TerminalCreateModal } from "@/components/terminals/TerminalCreateModal";
import { useTerminalList } from "@/hooks/terminals/useTerminalList";

const TerminalList = () => {
  const {
    createAllowed,
    entityFilters,
    isFetching,
    isLoading,
    isMockPreview,
    listPagination,
    onRetry,
    queryError,
    refresh,
    resourceLabel,
    terminals,
    totalCount,
  } = useTerminalList();

  return (
    <div className="resource-list-card">
      <ResourceListToolbar
        controls={entityFilters.controls}
        filterValues={entityFilters.value}
        headerButtons={
          createAllowed ? (
            <TerminalCreateModal
              onCreated={refresh}
              trigger={(show) => (
                <CreateButton
                  onClick={(e) => {
                    e.preventDefault();
                    show();
                  }}
                />
              )}
            />
          ) : null
        }
        isFetching={isFetching}
        onFilterChange={entityFilters.setFilter}
        onFilterReset={entityFilters.reset}
        onRefresh={refresh}
        resource="terminals"
        resourceLabel={resourceLabel}
        totalCount={totalCount}
      />
      <TerminalCardGrid
        isLoading={isLoading}
        isMockPreview={isMockPreview}
        onRetry={onRetry}
        pagination={listPagination}
        queryError={queryError}
        terminals={terminals}
      />
    </div>
  );
};

export { TerminalList };
