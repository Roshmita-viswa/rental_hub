import { ArrowRight, Zap, Shield, Clock } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { useListVehicles } from "@workspace/api-client-react";
import heroImg from "@assets/vehicles/hero.png";

export default function Home() {
  const { data: vehicles } = useListVehicles({ available: true });

  console.log("vehicles =", vehicles);
  console.log("type =", typeof vehicles);
  console.log("isArray =", Array.isArray(vehicles));

  const featured = Array.isArray(vehicles)
    ? vehicles.slice(0, 3)
    : [];

  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <section className="relative h-[80vh] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img 
            src={heroImg} 
            alt="City street with cars" 
            className="w-full h-full object-cover brightness-50"
          />
        </div>
        <div className="container relative z-10 mx-auto px-4 text-center text-white">
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-6 animate-in fade-in slide-in-from-bottom-8 duration-700">
            Control the road.
          </h1>
          <p className="text-xl md:text-2xl text-gray-200 mb-10 max-w-2xl mx-auto font-medium animate-in fade-in slide-in-from-bottom-8 duration-700 delay-150 fill-mode-both">
            Premium vehicles for the modern explorer. Cars, bikes, and scooters ready when you are.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center animate-in fade-in slide-in-from-bottom-8 duration-700 delay-300 fill-mode-both">
            <Button size="lg" className="text-lg px-8 py-6 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground" asChild>
              <Link href="/vehicles">
                Browse Vehicles <ArrowRight className="ml-2 w-5 h-5" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" className="text-lg px-8 py-6 rounded-full bg-white/10 hover:bg-white/20 border-white/20 text-white backdrop-blur-sm" asChild>
              <Link href="/register">Create Account</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section className="py-24 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Fast. Simple. Kinetic.</h2>
            <p className="text-muted-foreground text-lg">The premium booking experience you deserve.</p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-12">
            {[
              { icon: Zap, title: "Instant Booking", desc: "No lines, no paperwork. Book your vehicle in seconds and get on the road." },
              { icon: Shield, title: "Premium Fleet", desc: "Meticulously maintained cars, bikes, and scooters. Always clean, always ready." },
              { icon: Clock, title: "Flexible Terms", desc: "Rent for a day, a week, or a month. Control your journey on your terms." }
            ].map((feature, i) => (
              <div key={i} className="flex flex-col items-center text-center p-6 rounded-2xl bg-muted/30 border hover-elevate transition-all duration-300">
                <div className="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-6">
                  <feature.icon className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                <p className="text-muted-foreground">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Vehicles */}
      {featured.length > 0 && (
        <section className="py-24 bg-muted/20 border-t">
          <div className="container mx-auto px-4">
            <div className="flex justify-between items-end mb-12">
              <div>
                <h2 className="text-3xl md:text-4xl font-bold mb-2">Featured Fleet</h2>
                <p className="text-muted-foreground">Handpicked vehicles ready for your next adventure.</p>
              </div>
              <Button variant="ghost" className="hidden sm:flex" asChild>
                <Link href="/vehicles">View All <ArrowRight className="ml-2 w-4 h-4" /></Link>
              </Button>
            </div>
            
            <div className="grid md:grid-cols-3 gap-8">
              {featured.map((v) => (
                <Link key={v.id} href={`/vehicles/${v.id}`} className="group block">
                  <div className="rounded-2xl overflow-hidden bg-card border shadow-sm hover-elevate transition-all duration-300">
                    <div className="aspect-video overflow-hidden relative">
                      <img 
                        src={v.imageUrl} 
                        alt={v.name}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute top-4 right-4 bg-background/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                        {v.type}
                      </div>
                    </div>
                    <div className="p-6">
                      <div className="flex justify-between items-start mb-4">
                        <h3 className="text-xl font-bold group-hover:text-primary transition-colors">{v.name}</h3>
                        <div className="text-right">
                          <div className="text-lg font-bold">${v.pricePerDay}</div>
                          <div className="text-xs text-muted-foreground">/ day</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
            <div className="mt-8 text-center sm:hidden">
              <Button variant="outline" asChild>
                <Link href="/vehicles">View All Vehicles</Link>
              </Button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
