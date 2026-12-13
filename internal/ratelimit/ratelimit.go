// Package ratelimit нь IP тус бүрийн token-bucket хязгаарлагч (shard-лагдсан, lock contention багатай).
package ratelimit

import (
	"context"
	"hash/maphash"
	"sync"
	"time"
)

const shards = 64

type bucket struct {
	tokens float64
	last   time.Time
}

type shard struct {
	mu sync.Mutex
	m  map[string]*bucket
}

type Limiter struct {
	rate, burst float64
	seed        maphash.Seed
	shards      [shards]shard
}

// New: rate<=0 бол хязгааргүй (Allow үргэлж true).
func New(ratePerSec, burst float64) *Limiter {
	l := &Limiter{rate: ratePerSec, burst: burst, seed: maphash.MakeSeed()}
	for i := range l.shards {
		l.shards[i].m = make(map[string]*bucket)
	}
	return l
}

func (l *Limiter) Allow(key string) bool {
	if l == nil || l.rate <= 0 {
		return true
	}
	s := &l.shards[maphash.String(l.seed, key)%shards]
	now := time.Now()
	s.mu.Lock()
	defer s.mu.Unlock()
	b, ok := s.m[key]
	if !ok {
		s.m[key] = &bucket{tokens: l.burst - 1, last: now}
		return true
	}
	b.tokens = min(l.burst, b.tokens+now.Sub(b.last).Seconds()*l.rate)
	b.last = now
	if b.tokens < 1 {
		return false
	}
	b.tokens--
	return true
}

// Reserve — зардалтай хязгаар (ж: өөрчилсөн нүдний тоо): key-д дор хаяж 1 токен байвал n-ийг хасна (сөрөг болж болно —
// өр нь rate-ээр нөхөгдөнө; нэг хүсэлтийн илүүдэл n-ээс хэтрэхгүй) ба true. Токенгүй бол юу ч хасахгүй, false ба 1 токен
// хуримтлагдах хүртэлх хугацаа. Хэрэглээгүй хэсгийг Refund-аар буцаана. rate<=0 бол үргэлж true.
func (l *Limiter) Reserve(key string, n float64) (bool, time.Duration) {
	if l == nil || l.rate <= 0 {
		return true, 0
	}
	s := &l.shards[maphash.String(l.seed, key)%shards]
	now := time.Now()
	s.mu.Lock()
	defer s.mu.Unlock()
	b, ok := s.m[key]
	if !ok {
		b = &bucket{tokens: l.burst, last: now}
		s.m[key] = b
	}
	b.tokens = min(l.burst, b.tokens+now.Sub(b.last).Seconds()*l.rate)
	b.last = now
	if b.tokens < 1 {
		return false, time.Duration((1 - b.tokens) / l.rate * float64(time.Second))
	}
	b.tokens -= n
	return true, 0
}

// Refund — Reserve-ээр хассан боловч хэрэглээгүй n токеныг буцаана (burst-аас хэтрэхгүй).
func (l *Limiter) Refund(key string, n float64) {
	if l == nil || l.rate <= 0 || n <= 0 {
		return
	}
	s := &l.shards[maphash.String(l.seed, key)%shards]
	s.mu.Lock()
	defer s.mu.Unlock()
	if b, ok := s.m[key]; ok {
		b.tokens = min(l.burst, b.tokens+n)
	}
}

// idle — bucket-ийг устгаж болох идэвхгүй хугацаа: дор хаяж 3 минут, мөн дахин дүүрэх хугацаанаас (burst/rate)
// багагүй — урт цонхтой хязгаар (ж: цагт 30) устгагдаад шинээр бүтэн burst авахгүй.
func (l *Limiter) idle() time.Duration {
	d := 3 * time.Minute
	if l.rate > 0 {
		d = max(d, time.Duration(l.burst/l.rate*float64(time.Second)))
	}
	return d
}

// Janitor нь удаан идэвхгүй байсан (дахин дүүрсэн) bucket-уудыг устгаж санах ойг хэмнэнэ.
func (l *Limiter) Janitor(ctx context.Context) {
	t := time.NewTicker(time.Minute)
	defer t.Stop()
	idle := l.idle()
	for {
		select {
		case <-ctx.Done():
			return
		case now := <-t.C:
			for i := range l.shards {
				s := &l.shards[i]
				s.mu.Lock()
				for k, b := range s.m {
					// Өртэй (Reserve) bucket бүтэн дүүрэх хүртэл хадгалагдана — устгавал шинээр бүтэн burst авна.
					if el := now.Sub(b.last); el > idle && (l.rate <= 0 || b.tokens+el.Seconds()*l.rate >= l.burst) {
						delete(s.m, k)
					}
				}
				s.mu.Unlock()
			}
		}
	}
}
