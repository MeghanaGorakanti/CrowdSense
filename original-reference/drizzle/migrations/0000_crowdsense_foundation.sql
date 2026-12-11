CREATE TYPE public.app_role AS ENUM ('user', 'admin');
CREATE TABLE public.profiles (id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE, display_name text NOT NULL DEFAULT 'CrowdSense member' CHECK (char_length(display_name) BETWEEN 1 AND 80), created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, UPDATE ON public.profiles TO authenticated; GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY profiles_read ON public.profiles FOR SELECT TO authenticated USING (id = (select auth.uid()));
CREATE POLICY profiles_update ON public.profiles FOR UPDATE TO authenticated USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));
CREATE TABLE public.user_roles (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, role public.app_role NOT NULL DEFAULT 'user', UNIQUE(user_id, role));
GRANT SELECT ON public.user_roles TO authenticated; GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY roles_read ON public.user_roles FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role) $$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon; GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
CREATE FUNCTION public.create_member_profile() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$ BEGIN INSERT INTO public.profiles(id, display_name) VALUES (NEW.id, coalesce(nullif(left(trim(NEW.raw_user_meta_data ->> 'display_name'),80),''), nullif(left(trim(NEW.raw_user_meta_data ->> 'full_name'),80),''), 'CrowdSense member')); INSERT INTO public.user_roles(user_id, role) VALUES (NEW.id, 'user'); RETURN NEW; END $$;
REVOKE EXECUTE ON FUNCTION public.create_member_profile() FROM public, anon, authenticated;
CREATE TRIGGER crowdsense_member_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.create_member_profile();
INSERT INTO public.profiles(id) SELECT id FROM auth.users ON CONFLICT DO NOTHING;
INSERT INTO public.user_roles(user_id,role) SELECT id,'user' FROM auth.users ON CONFLICT DO NOTHING;
CREATE TABLE public.location_categories (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text UNIQUE NOT NULL, slug text UNIQUE NOT NULL);
GRANT SELECT ON public.location_categories TO anon; GRANT SELECT,INSERT,UPDATE,DELETE ON public.location_categories TO authenticated; GRANT ALL ON public.location_categories TO service_role;
ALTER TABLE public.location_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY categories_read ON public.location_categories FOR SELECT TO anon,authenticated USING (true);
CREATE POLICY categories_insert ON public.location_categories FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY categories_update ON public.location_categories FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()),'admin'))) WITH CHECK ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY categories_delete ON public.location_categories FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));
CREATE TABLE public.locations (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), category_id uuid NOT NULL REFERENCES public.location_categories(id), name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 160), address text NOT NULL, city text NOT NULL, latitude double precision NOT NULL CHECK(latitude BETWEEN -90 AND 90), longitude double precision NOT NULL CHECK(longitude BETWEEN -180 AND 180), timezone text NOT NULL DEFAULT 'Asia/Kolkata', opens_at time NOT NULL DEFAULT '09:00', closes_at time NOT NULL DEFAULT '21:00', capacity integer CHECK(capacity > 0), is_sample boolean NOT NULL DEFAULT true, is_active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX locations_category_idx ON public.locations(category_id); CREATE INDEX locations_city_idx ON public.locations(city);
GRANT SELECT ON public.locations TO anon; GRANT SELECT,INSERT,UPDATE,DELETE ON public.locations TO authenticated; GRANT ALL ON public.locations TO service_role;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
CREATE POLICY locations_anon_read ON public.locations FOR SELECT TO anon USING(is_active);
CREATE POLICY locations_member_read ON public.locations FOR SELECT TO authenticated USING(is_active OR (select public.has_role((select auth.uid()),'admin')));
CREATE POLICY locations_insert ON public.locations FOR INSERT TO authenticated WITH CHECK((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY locations_update ON public.locations FOR UPDATE TO authenticated USING((select public.has_role((select auth.uid()),'admin'))) WITH CHECK((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY locations_delete ON public.locations FOR DELETE TO authenticated USING((select public.has_role((select auth.uid()),'admin')));
CREATE TABLE public.historical_crowd_records (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), location_id uuid NOT NULL REFERENCES public.locations(id), recorded_at timestamptz NOT NULL, crowd_count integer NOT NULL CHECK(crowd_count >= 0), source text NOT NULL CHECK(source IN ('synthetic','observed','authorized_video')), UNIQUE(location_id,recorded_at,source));
GRANT SELECT ON public.historical_crowd_records TO anon,authenticated; GRANT ALL ON public.historical_crowd_records TO service_role;
ALTER TABLE public.historical_crowd_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY history_read ON public.historical_crowd_records FOR SELECT TO anon,authenticated USING(EXISTS(SELECT 1 FROM public.locations WHERE locations.id = location_id AND is_active));
CREATE INDEX history_location_time_idx ON public.historical_crowd_records(location_id,recorded_at DESC);
CREATE TABLE public.crowd_predictions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), location_id uuid NOT NULL REFERENCES public.locations(id), target_at timestamptz NOT NULL, predicted_count double precision NOT NULL CHECK(predicted_count >= 0), crowd_level text NOT NULL CHECK(crowd_level IN ('Low','Medium','High','Very High')), model_version text NOT NULL, data_source text NOT NULL CHECK(data_source IN ('synthetic','observed','mixed')), created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.crowd_predictions TO anon,authenticated; GRANT ALL ON public.crowd_predictions TO service_role;
ALTER TABLE public.crowd_predictions ENABLE ROW LEVEL SECURITY;
CREATE POLICY predictions_read ON public.crowd_predictions FOR SELECT TO anon,authenticated USING(EXISTS(SELECT 1 FROM public.locations WHERE locations.id = location_id AND is_active));
CREATE INDEX predictions_location_time_idx ON public.crowd_predictions(location_id,target_at DESC);
CREATE TABLE public.user_crowd_reports (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, location_id uuid NOT NULL REFERENCES public.locations(id), crowd_level text NOT NULL CHECK(crowd_level IN ('Low','Medium','High','Very High')), waiting_minutes integer CHECK(waiting_minutes BETWEEN 0 AND 1440), description text CHECK(char_length(description) <= 1000), moderation_state text NOT NULL DEFAULT 'pending' CHECK(moderation_state IN ('pending','published','rejected')), created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.user_crowd_reports TO anon,authenticated; GRANT ALL ON public.user_crowd_reports TO service_role;
ALTER TABLE public.user_crowd_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY reports_anon_read ON public.user_crowd_reports FOR SELECT TO anon USING(moderation_state='published');
CREATE POLICY reports_member_read ON public.user_crowd_reports FOR SELECT TO authenticated USING(moderation_state='published' OR user_id=(select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));
CREATE INDEX reports_user_time_idx ON public.user_crowd_reports(user_id,created_at DESC); CREATE INDEX reports_location_time_idx ON public.user_crowd_reports(location_id,created_at DESC);
CREATE TABLE public.feedback (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL, name text NOT NULL CHECK(char_length(name) BETWEEN 1 AND 80), email text NOT NULL, category text NOT NULL CHECK(category IN ('Website Design','Prediction Accuracy','User Experience','Bug Report','Feature Request','Other')), rating integer NOT NULL CHECK(rating BETWEEN 1 AND 5), message text NOT NULL CHECK(char_length(message) BETWEEN 1 AND 3000), created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.feedback TO authenticated; GRANT ALL ON public.feedback TO service_role;
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY feedback_admin_read ON public.feedback FOR SELECT TO authenticated USING((select public.has_role((select auth.uid()),'admin')));
CREATE INDEX feedback_category_time_idx ON public.feedback(category,created_at DESC); CREATE INDEX feedback_user_idx ON public.feedback(user_id);
CREATE TABLE public.holidays (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), date date NOT NULL, region text NOT NULL, name text NOT NULL, UNIQUE(date,region,name));
GRANT SELECT ON public.holidays TO anon,authenticated; GRANT ALL ON public.holidays TO service_role;
ALTER TABLE public.holidays ENABLE ROW LEVEL SECURITY; CREATE POLICY holidays_read ON public.holidays FOR SELECT TO anon,authenticated USING(true);
CREATE TABLE public.search_history (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, location_id uuid NOT NULL REFERENCES public.locations(id), created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT,INSERT,DELETE ON public.search_history TO authenticated; GRANT ALL ON public.search_history TO service_role;
ALTER TABLE public.search_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY searches_read ON public.search_history FOR SELECT TO authenticated USING(user_id=(select auth.uid()));
CREATE POLICY searches_insert ON public.search_history FOR INSERT TO authenticated WITH CHECK(user_id=(select auth.uid()));
CREATE POLICY searches_delete ON public.search_history FOR DELETE TO authenticated USING(user_id=(select auth.uid()));
CREATE INDEX searches_user_time_idx ON public.search_history(user_id,created_at DESC); CREATE INDEX searches_location_idx ON public.search_history(location_id);
INSERT INTO public.location_categories(name,slug) VALUES ('Shopping malls','shopping-malls'),('Hospitals','hospitals'),('Railway stations','railway-stations'),('Bus stations','bus-stations'),('Tourist places','tourist-places'),('Restaurants','restaurants'),('Government offices','government-offices');
INSERT INTO public.locations(category_id,name,address,city,latitude,longitude,opens_at,closes_at) VALUES
((SELECT id FROM public.location_categories WHERE slug='shopping-malls'),'Lakeside Shopping Centre','Sample: Whitefield district','Bengaluru',12.97,77.75,'10:00','22:00'),
((SELECT id FROM public.location_categories WHERE slug='hospitals'),'Green Valley Hospital','Sample: Jayanagar district','Bengaluru',12.92,77.58,'00:00','23:59'),
((SELECT id FROM public.location_categories WHERE slug='railway-stations'),'Central Railway Station','Sample: Majestic district','Bengaluru',12.98,77.57,'00:00','23:59'),
((SELECT id FROM public.location_categories WHERE slug='bus-stations'),'City Bus Terminal','Sample: Majestic district','Bengaluru',12.979,77.573,'00:00','23:59'),
((SELECT id FROM public.location_categories WHERE slug='tourist-places'),'Botanical Garden','Sample: Lalbagh district','Bengaluru',12.95,77.59,'06:00','19:00'),
((SELECT id FROM public.location_categories WHERE slug='restaurants'),'The Garden Kitchen','Sample: Indiranagar district','Bengaluru',12.97,77.64,'11:00','23:00'),
((SELECT id FROM public.location_categories WHERE slug='government-offices'),'City Services Office','Sample: central business district','Bengaluru',12.976,77.591,'09:00','17:00');