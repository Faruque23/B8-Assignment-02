export interface Event {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string; // NUMERIC comes back from pg as a string, e.g. "1500.00"
  organizer_id: number;
  created_at: Date;
  updated_at: Date;
}

export interface EventOrganizer {
  id: number;
  name: string;
  email: string;
}

export interface EventWithOrganizer extends Omit<Event, "created_at" | "updated_at"> {
  organizer: EventOrganizer;
  created_at: Date;
  updated_at: Date;
}
