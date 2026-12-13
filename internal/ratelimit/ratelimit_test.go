package ratelimit

import (
	"testing"
	"time"
)

// Reserve: токен байвал n-ийг (өр болтол) хасна; өртэй үед татгалзаж хүлээх хугацааг өгнө; Refund буцаана.
func TestReserveRefund(t *testing.T) {
	l := New(1, 10)
	if ok, _ := l.Reserve("t", 25); !ok {
		t.Fatal("эхний Reserve зөвшөөрөгдөх ёстой")
	}
	ok, wait := l.Reserve("t", 1)
	if ok || wait < 15*time.Second || wait > 17*time.Second {
		t.Fatalf("өр -15: татгалзаж ~16 сек хүлээлгэх ёстой: %v %v", ok, wait)
	}
	l.Refund("t", 20)
	if ok, _ := l.Reserve("t", 1); !ok {
		t.Fatal("Refund-ийн дараа зөвшөөрөгдөх ёстой")
	}
	l.Refund("t", 1000)
	for i := 0; i < 10; i++ {
		if !l.Allow("t") {
			t.Fatalf("Refund burst-аас хэтрэхгүй, гэхдээ бүтэн дүүрнэ: %d", i)
		}
	}
	if l.Allow("t") {
		t.Fatal("burst 10-аас хэтэрсэн")
	}
	if ok, _ := New(0, 0).Reserve("x", 1e9); !ok {
		t.Fatal("rate 0 бол хязгааргүй")
	}
}

func TestBurstThenBlock(t *testing.T) {
	l := New(1, 5)
	allowed := 0
	for i := 0; i < 20; i++ {
		if l.Allow("1.2.3.4") {
			allowed++
		}
	}
	if allowed != 5 {
		t.Fatalf("burst 5 байх ёстой, %d", allowed)
	}
	if !l.Allow("5.6.7.8") {
		t.Fatal("өөр IP хязгаарлагдах ёсгүй")
	}
	if !New(0, 0).Allow("x") {
		t.Fatal("rate 0 бол хязгааргүй")
	}
}

// Урт цонхтой хязгаарын bucket дахин дүүрэхээс өмнө цэвэрлэгдэхгүй (цэвэрлэгдвэл шинээр бүтэн burst авна).
func TestIdleCoversRefill(t *testing.T) {
	if d := New(1, 5).idle(); d.Minutes() != 3 {
		t.Fatalf("богино цонх: %v", d)
	}
	if d := New(30.0/3600, 30).idle(); d.Hours() != 1 {
		t.Fatalf("цагт 30: %v", d)
	}
	if d := New(0, 0).idle(); d.Minutes() != 3 {
		t.Fatalf("хязгааргүй: %v", d)
	}
}
