import { useState } from "react";
import { useListVehicles, getListVehiclesQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Filter, Fuel, Users, Settings } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function Vehicles() {
  const [search, setSearch] = useState("");
  const [type, setType] = useState<string>("all");
  const [availableOnly, setAvailableOnly] = useState(false);

  const { data: vehicles, isLoading } = useListVehicles({
    search: search || undefined,
    type: type !== "all" ? type : undefined,
    available: availableOnly ? true : undefined,
  });

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8 space-y-4">
        <h1 className="text-3xl font-bold tracking-tight">Explore the Fleet</h1>
        <p className="text-muted-foreground">Find the perfect vehicle for your next journey.</p>
        
        <div className="flex flex-col sm:flex-row gap-4 mt-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Search by name or brand..." 
              className="pl-9 h-12"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={type} onValueChange={setType}>
            <SelectTrigger className="w-full sm:w-[180px] h-12">
              <SelectValue placeholder="Vehicle Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="car">Cars</SelectItem>
              <SelectItem value="bike">Bikes</SelectItem>
              <SelectItem value="scooter">Scooters</SelectItem>
            </SelectContent>
          </Select>
          <Button 
            variant={availableOnly ? "default" : "outline"} 
            className="h-12"
            onClick={() => setAvailableOnly(!availableOnly)}
          >
            <Filter className="w-4 h-4 mr-2" />
            {availableOnly ? "Available Only" : "Show All"}
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="flex flex-col space-y-3">
              <Skeleton className="h-[250px] w-full rounded-xl" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-[250px]" />
                <Skeleton className="h-4 w-[200px]" />
              </div>
            </div>
          ))}
        </div>
      ) : vehicles?.length === 0 ? (
        <div className="text-center py-24 bg-muted/20 rounded-2xl border border-dashed">
          <h3 className="text-lg font-semibold mb-2">No vehicles found</h3>
          <p className="text-muted-foreground">Try adjusting your search or filters to find what you're looking for.</p>
          <Button variant="outline" className="mt-4" onClick={() => { setSearch(""); setType("all"); setAvailableOnly(false); }}>
            Clear Filters
          </Button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          {vehicles?.map((v) => (
            <Card key={v.id} className="overflow-hidden hover-elevate transition-all duration-300 flex flex-col group">
              <div className="aspect-[4/3] overflow-hidden relative bg-muted">
                <img 
                  src={v.imageUrl} 
                  alt={v.name}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute top-4 right-4 flex gap-2">
                  <Badge variant="secondary" className="bg-background/90 backdrop-blur-sm uppercase font-bold tracking-wider">
                    {v.type}
                  </Badge>
                  {!v.available && (
                    <Badge variant="destructive" className="uppercase font-bold tracking-wider">
                      Unavailable
                    </Badge>
                  )}
                </div>
              </div>
              <CardContent className="p-6 flex-1">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-bold group-hover:text-primary transition-colors">{v.name}</h3>
                    {v.brand && <p className="text-sm text-muted-foreground">{v.brand} {v.year ? `• ${v.year}` : ''}</p>}
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-black text-primary">${v.pricePerDay}</div>
                    <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">/ day</div>
                  </div>
                </div>
                
                <div className="grid grid-cols-3 gap-2 pt-4 border-t">
                  {v.seats && (
                    <div className="flex flex-col items-center justify-center bg-muted/50 rounded-lg p-2 text-xs">
                      <Users className="w-4 h-4 mb-1 text-muted-foreground" />
                      <span>{v.seats} Seats</span>
                    </div>
                  )}
                  {v.transmission && (
                    <div className="flex flex-col items-center justify-center bg-muted/50 rounded-lg p-2 text-xs">
                      <Settings className="w-4 h-4 mb-1 text-muted-foreground" />
                      <span className="capitalize">{v.transmission}</span>
                    </div>
                  )}
                  {v.fuel && (
                    <div className="flex flex-col items-center justify-center bg-muted/50 rounded-lg p-2 text-xs">
                      <Fuel className="w-4 h-4 mb-1 text-muted-foreground" />
                      <span className="capitalize">{v.fuel}</span>
                    </div>
                  )}
                </div>
              </CardContent>
              <CardFooter className="p-6 pt-0 mt-auto">
                <Button className="w-full" asChild>
                  <Link href={`/vehicles/${v.id}`}>View Details</Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
