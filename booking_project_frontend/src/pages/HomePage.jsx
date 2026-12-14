import DrawerLayout from "../components/layout/DrawerLayout";
import SearchPropertiesForm from "../components/forms/SearchPropertiesForm";
import PropertyPriceFilter from "../components/forms/filters/PropertyPriceFilter";
import PropertyTypeFilter from "../components/forms/filters/PropertyTypeFilter";
import SearchResults from "../components/property/SearchResults";

export default function HomePage() {
  const sidebarContent = (
    <div className="flex flex-col gap-6 p-4">
      <PropertyPriceFilter />
      <PropertyTypeFilter />
    </div>
  );

  return (
    <DrawerLayout sidebar={sidebarContent} title="Search Filters">
      <div className="flex flex-col gap-6 p-4 md:p-6">
        <SearchPropertiesForm />
        <SearchResults />
      </div>
    </DrawerLayout>
  );
}
