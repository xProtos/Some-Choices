// =============================================================================
// Go full-stack example — Gin + GORM (Postgres) + JWT + HTMX (html/template)
// + Prometheus /metrics. Replace with your real app; the wiring is the point.
// =============================================================================
package main

import (
	"html/template"
	"log"
	"net/http"
	"os"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"github.com/prometheus/client_golang/prometheus"
	"github.com/prometheus/client_golang/prometheus/promhttp"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

// ---- Model (GORM) ----------------------------------------------------------
type Note struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	Body      string    `json:"body"`
	CreatedAt time.Time `json:"created_at"`
}

// ---- Prometheus ------------------------------------------------------------
var httpRequests = prometheus.NewCounterVec(
	prometheus.CounterOpts{Name: "http_requests_total", Help: "HTTP requests by path"},
	[]string{"path", "method", "status"},
)

// ---- HTMX page (server-rendered, zero JS build step) -----------------------
var page = template.Must(template.New("index").Parse(`<!DOCTYPE html>
<html><head><title>Go Full-Stack</title>
<script src="https://unpkg.com/htmx.org@2.0.4"></script>
<style>body{font-family:system-ui;max-width:640px;margin:3rem auto;padding:0 1rem}
li{margin:.4rem 0}form{display:flex;gap:.5rem;margin:1rem 0}</style></head>
<body>
<h1>Go + Gin + GORM + HTMX</h1>
<form hx-post="/notes" hx-target="#notes" hx-swap="beforeend" hx-on::after-request="this.reset()">
  <input name="body" placeholder="Write a note..." required style="flex:1">
  <button>Add</button>
</form>
<ul id="notes">{{range .}}<li>{{.Body}}</li>{{end}}</ul>
</body></html>`))

func main() {
	// ---- DB (retry: compose healthcheck-gating makes this near-instant) ----
	dsn := os.Getenv("DATABASE_URL")
	var db *gorm.DB
	var err error
	for i := 0; i < 10; i++ {
		db, err = gorm.Open(postgres.Open(dsn), &gorm.Config{})
		if err == nil {
			break
		}
		time.Sleep(2 * time.Second)
	}
	if err != nil {
		log.Fatalf("db connect failed: %v", err)
	}
	if err := db.AutoMigrate(&Note{}); err != nil {
		log.Fatalf("migrate failed: %v", err)
	}

	prometheus.MustRegister(httpRequests)

	if os.Getenv("GIN_MODE") == "" {
		gin.SetMode(gin.ReleaseMode)
	}
	r := gin.New()
	r.Use(gin.Logger(), gin.Recovery())

	// Count requests for Prometheus
	r.Use(func(c *gin.Context) {
		c.Next()
		httpRequests.WithLabelValues(c.FullPath(), c.Request.Method,
			http.StatusText(c.Writer.Status())).Inc()
	})

	// ---- Health + metrics ----
	r.GET("/health", func(c *gin.Context) {
		sqlDB, err := db.DB()
		if err != nil || sqlDB.Ping() != nil {
			c.JSON(http.StatusServiceUnavailable, gin.H{"status": "degraded"})
			return
		}
		c.JSON(http.StatusOK, gin.H{"status": "ok", "db": "up"})
	})
	r.GET("/metrics", gin.WrapH(promhttp.Handler()))

	// ---- HTMX frontend ----
	r.GET("/", func(c *gin.Context) {
		var notes []Note
		db.Order("id desc").Limit(50).Find(&notes)
		c.Status(http.StatusOK)
		_ = page.Execute(c.Writer, notes)
	})
	r.POST("/notes", func(c *gin.Context) {
		n := Note{Body: c.PostForm("body")}
		if n.Body == "" {
			c.String(http.StatusBadRequest, "empty note")
			return
		}
		db.Create(&n)
		c.String(http.StatusOK, "<li>%s</li>", template.HTMLEscapeString(n.Body))
	})

	// ---- JWT-protected API example ----
	api := r.Group("/api", jwtMiddleware())
	api.GET("/notes", func(c *gin.Context) {
		var notes []Note
		db.Order("id desc").Find(&notes)
		c.JSON(http.StatusOK, notes)
	})

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	log.Printf("listening on :%s", port)
	if err := r.Run("0.0.0.0:" + port); err != nil {
		log.Fatal(err)
	}
}

// jwtMiddleware validates Bearer tokens signed with JWT_SECRET (HS256).
func jwtMiddleware() gin.HandlerFunc {
	secret := []byte(os.Getenv("JWT_SECRET"))
	return func(c *gin.Context) {
		auth := c.GetHeader("Authorization")
		if len(auth) < 8 || auth[:7] != "Bearer " {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "missing bearer token"})
			return
		}
		tok, err := jwt.Parse(auth[7:], func(t *jwt.Token) (any, error) {
			if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok {
				return nil, jwt.ErrSignatureInvalid
			}
			return secret, nil
		})
		if err != nil || !tok.Valid {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "invalid token"})
			return
		}
		c.Next()
	}
}
